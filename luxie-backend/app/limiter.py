import os

from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

TRUST_PROXY = os.getenv("TRUST_PROXY", "false").strip().lower() == "true"
# Optional shared store (e.g. Upstash). Without it, cache and rate limits live in memory.
REDIS_URL = os.getenv("REDIS_URL", "").strip()


def client_key(request: Request) -> str:
    """Identify the client; behind a trusted proxy use the address that proxy appended."""
    if TRUST_PROXY:
        forwarded = request.headers.get("x-forwarded-for", "")
        parts = [part.strip() for part in forwarded.split(",") if part.strip()]
        if parts:
            return parts[-1]
    return get_remote_address(request)


limiter = Limiter(key_func=client_key, storage_uri=REDIS_URL or None)
