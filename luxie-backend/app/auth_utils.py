import os
import secrets
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from jose import JWTError, jwt
from passlib.context import CryptContext

load_dotenv()

_PLACEHOLDER_SECRETS = {"", "change-me-to-a-long-random-string", "luxcie-development-secret-change-me"}
SECRET_KEY = os.getenv("SECRET_KEY", "").strip()
if SECRET_KEY in _PLACEHOLDER_SECRETS:
    # Never fall back to a known value; sessions simply reset on restart until a real key is set.
    SECRET_KEY = secrets.token_urlsafe(48)
    print("[auth] SECRET_KEY is not set; using a temporary random key. Set SECRET_KEY in .env.")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

password_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return password_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return password_context.verify(plain_password, hashed_password)
    except ValueError:
        return False


def create_access_token(subject: str, version: int = 0, expires_delta: timedelta | None = None) -> str:
    expires_at = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {"sub": subject, "ver": version, "exp": expires_at}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> tuple[str, int] | None:
    """Return (email, token_version) for a valid token, otherwise None."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        subject = payload.get("sub")
        if subject is None:
            return None
        return str(subject), int(payload.get("ver", 0))
    except (JWTError, ValueError, TypeError):
        return None