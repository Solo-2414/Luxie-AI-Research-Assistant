import os
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth_utils import ACCESS_TOKEN_EXPIRE_MINUTES, create_access_token, decode_access_token, hash_password, verify_password
from ..database import get_db
from ..limiter import limiter
from ..models import User
from ..schemas import UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)
AUTH_COOKIE_MAX_AGE = ACCESS_TOKEN_EXPIRE_MINUTES * 60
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
