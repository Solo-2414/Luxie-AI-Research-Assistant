import base64
import hashlib
import logging
import os
import secrets
from typing import Annotated
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer
from fastapi.responses import RedirectResponse
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from ..auth_utils import ACCESS_TOKEN_EXPIRE_MINUTES, create_access_token, decode_access_token, hash_password, verify_password
from ..database import get_db
from ..limiter import limiter
from ..models import User
from ..schemas import UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)
logger = logging.getLogger(__name__)
AUTH_COOKIE_MAX_AGE = ACCESS_TOKEN_EXPIRE_MINUTES * 60
GOOGLE_STATE_COOKIE = "google_oauth_state"
GOOGLE_VERIFIER_COOKIE = "google_oauth_verifier"
GOOGLE_NONCE_COOKIE = "google_oauth_nonce"
GOOGLE_OAUTH_COOKIE_MAX_AGE = 600
# Cross-site deployments (Vercel + separate API) need Secure + SameSite=None.
# Local http dev should set COOKIE_SECURE=false so the browser keeps the cookie.
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").strip().lower() != "false"
COOKIE_SAMESITE = "none" if COOKIE_SECURE else "lax"


def set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=f"Bearer {token}",
        httponly=True,
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
        max_age=AUTH_COOKIE_MAX_AGE,
        path="/",
    )


def get_cookie_token(request: Request) -> str | None:
    cookie_value = request.cookies.get("access_token")
    if not cookie_value:
        return None
    scheme, _, token = cookie_value.partition(" ")
    return token if scheme.lower() == "bearer" else cookie_value


def _frontend_url() -> str:
    configured = os.getenv("FRONTEND_URL", "").strip()
    if not configured:
        configured = os.getenv("FRONTEND_ORIGIN", "").strip()
    if not configured:
        configured = next(
            (origin.strip() for origin in os.getenv("FRONTEND_ORIGINS", "").split(",") if origin.strip()),
            "",
        )
    if not configured and not COOKIE_SECURE:
        configured = "http://localhost:3000"
    if not configured or not configured.startswith(("https://", "http://")):
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Frontend URL is not configured")
    return configured.rstrip("/")


def _google_oauth_config() -> tuple[str, str, str] | None:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    redirect_uri = os.getenv("GOOGLE_REDIRECT_URI", "").strip()
    if not client_id or not client_secret or not redirect_uri:
        return None
    return client_id, client_secret, redirect_uri


def _set_oauth_cookie(response: Response, key: str, value: str) -> None:
    response.set_cookie(
        key=key,
        value=value,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=GOOGLE_OAUTH_COOKIE_MAX_AGE,
        path="/api/auth/google",
    )


def _clear_oauth_cookies(response: Response) -> None:
    for key in (GOOGLE_STATE_COOKIE, GOOGLE_VERIFIER_COOKIE, GOOGLE_NONCE_COOKIE):
        response.delete_cookie(
            key=key,
            path="/api/auth/google",
            secure=COOKIE_SECURE,
            samesite="lax",
            httponly=True,
        )


def _google_error_redirect(error: str) -> RedirectResponse:
    response = RedirectResponse(
        f"{_frontend_url()}/login?{urlencode({'auth_error': error})}",
        status_code=status.HTTP_303_SEE_OTHER,
    )
    _clear_oauth_cookies(response)
    return response


class GoogleOAuthError(Exception):
    pass


class GoogleAccountConflict(Exception):
    pass


def _verify_google_id_token(token: str, client_id: str, nonce: str) -> dict[str, object]:
    try:
        claims = google_id_token.verify_oauth2_token(token, GoogleRequest(), client_id)
    except (GoogleAuthError, ValueError) as exc:
        raise GoogleOAuthError("Google ID token verification failed") from exc
    if claims.get("nonce") != nonce:
        raise GoogleOAuthError("Google ID token nonce did not match")
    if claims.get("email_verified") is not True:
        raise GoogleOAuthError("Google account email is not verified")
    email = claims.get("email")
    subject = claims.get("sub")
    if not isinstance(email, str) or not email.strip() or not isinstance(subject, str) or not subject:
        raise GoogleOAuthError("Google account did not provide a verified email and subject")
    return claims


async def _fetch_google_identity(
    code: str,
    code_verifier: str,
    nonce: str,
    client_id: str,
    client_secret: str,
    redirect_uri: str,
) -> dict[str, object]:
    async with httpx.AsyncClient(timeout=10) as client:
        token_response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
                "code_verifier": code_verifier,
            },
        )
        token_response.raise_for_status()
    token_payload = token_response.json()
    if not isinstance(token_payload, dict):
        raise GoogleOAuthError("Google token response was not a JSON object")
    id_token_value = token_payload.get("id_token")
    if not isinstance(id_token_value, str):
        raise GoogleOAuthError("Google token response did not contain an ID token")
    return await run_in_threadpool(_verify_google_id_token, id_token_value, client_id, nonce)


def _get_or_create_google_user(db: Session, claims: dict[str, object]) -> User:
    email = str(claims["email"]).strip().lower()
    subject = str(claims["sub"])
    full_name = claims.get("name")
    display_name = full_name.strip()[:255] if isinstance(full_name, str) and full_name.strip() else None

    user = db.scalar(select(User).where(User.google_sub == subject))
    if user is not None:
        return user

    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        if user.google_sub is not None and user.google_sub != subject:
            raise GoogleAccountConflict("This email is already linked to another Google account")
        user.google_sub = subject
        if not user.full_name and display_name:
            user.full_name = display_name
    else:
        user = User(
            email=email,
            full_name=display_name,
            hashed_password=hash_password(secrets.token_urlsafe(48)),
            google_sub=subject,
        )
        db.add(user)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise GoogleAccountConflict("The Google account could not be linked to this email") from exc
    db.refresh(user)
    return user


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    full_name: str | None = Field(default=None, max_length=255)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def resolve_user(db: Session, token: str | None) -> User | None:
    """Return the user for a valid, non-revoked token."""
    if not token:
        return None
    claims = decode_access_token(token)
    if claims is None:
        return None
    email, version = claims
    user = db.scalar(select(User).where(User.email == email))
    if user is None or user.token_version != version:
        return None
    return user


def get_current_user(
    request: Request,
    token: Annotated[str | None, Depends(optional_oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    token = token or get_cookie_token(request)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    user = resolve_user(db, token)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid, expired or revoked authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_optional_current_user(
    request: Request,
    token: Annotated[str | None, Depends(optional_oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User | None:
    return resolve_user(db, token or get_cookie_token(request))


@router.get("/google/start", include_in_schema=False)
def google_login_start() -> RedirectResponse:
    config = _google_oauth_config()
    if config is None:
        return _google_error_redirect("google_not_configured")

    client_id, _, redirect_uri = config
    state = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest()).decode("ascii").rstrip("=")
    query = urlencode(
        {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "nonce": nonce,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
        }
    )
    response = RedirectResponse(
        f"https://accounts.google.com/o/oauth2/v2/auth?{query}",
        status_code=status.HTTP_302_FOUND,
    )
    _set_oauth_cookie(response, GOOGLE_STATE_COOKIE, state)
    _set_oauth_cookie(response, GOOGLE_VERIFIER_COOKIE, verifier)
    _set_oauth_cookie(response, GOOGLE_NONCE_COOKIE, nonce)
    return response


@router.get("/google/callback", include_in_schema=False)
async def google_login_callback(
    request: Request,
    db: Annotated[Session, Depends(get_db)],
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
) -> RedirectResponse:
    stored_state = request.cookies.get(GOOGLE_STATE_COOKIE, "")
    if not state or not stored_state or not secrets.compare_digest(state, stored_state):
        return _google_error_redirect("google_state")
    if error:
        return _google_error_redirect("google_cancelled")
    if not code:
        return _google_error_redirect("google_failed")

    config = _google_oauth_config()
    verifier = request.cookies.get(GOOGLE_VERIFIER_COOKIE)
    nonce = request.cookies.get(GOOGLE_NONCE_COOKIE)
    if config is None or not verifier or not nonce:
        return _google_error_redirect("google_not_configured")

    client_id, client_secret, redirect_uri = config
    try:
        claims = await _fetch_google_identity(code, verifier, nonce, client_id, client_secret, redirect_uri)
        user = _get_or_create_google_user(db, claims)
    except GoogleAccountConflict:
        return _google_error_redirect("google_account_conflict")
    except (GoogleOAuthError, GoogleAuthError, httpx.HTTPError, ValueError) as exc:
        logger.warning("Google OAuth callback rejected (%s)", type(exc).__name__)
        return _google_error_redirect("google_failed")

    response = RedirectResponse(f"{_frontend_url()}/research", status_code=status.HTTP_303_SEE_OTHER)
    set_auth_cookie(response, create_access_token(user.email, user.token_version))
    _clear_oauth_cookies(response)
    return response


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, payload: RegisterRequest, response: Response, db: Annotated[Session, Depends(get_db)]) -> User:
    email = str(payload.email).lower()
    if db.scalar(select(User).where(User.email == email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user = User(
        email=email,
        full_name=payload.full_name.strip() if payload.full_name else None,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")
    db.refresh(user)

    access_token = create_access_token(user.email, user.token_version)
    set_auth_cookie(response, access_token)
    return user


@router.post("/login", response_model=UserResponse)
@limiter.limit("10/minute")
def login(request: Request, payload: LoginRequest, response: Response, db: Annotated[Session, Depends(get_db)]) -> User:
    email = str(payload.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(user.email, user.token_version)
    set_auth_cookie(response, access_token)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    response: Response,
    db: Annotated[Session, Depends(get_db)],
    token: Annotated[str | None, Depends(optional_oauth2_scheme)] = None,
) -> None:
    # Bumping the version invalidates every token issued for this account (sign out everywhere).
    user = resolve_user(db, token or get_cookie_token(request))
    if user is not None:
        user.token_version += 1
        db.commit()
    response.delete_cookie(key="access_token", path="/", secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, httponly=True)

@router.get("/me", response_model=UserResponse)
def me(response: Response, current_user: Annotated[User, Depends(get_current_user)]) -> UserResponse:
    # Sliding session: active users get a fresh token each time the session is checked.
    set_auth_cookie(response, create_access_token(current_user.email, current_user.token_version))
    return current_user
