from urllib.parse import parse_qs, urlparse

import pytest
from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from app.routers import auth
from conftest import register


def configure_google(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "client-id")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "client-secret")
    monkeypatch.setenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/google/callback")
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:3000")


def start_google(client, monkeypatch):
    configure_google(monkeypatch)
    response = client.get("/api/auth/google/start", follow_redirects=False)
    query = parse_qs(urlparse(response.headers["location"]).query)
    return response, query


@pytest.mark.asyncio
async def test_google_callback_creates_account_and_sets_session(client, monkeypatch):
    _, query = start_google(client, monkeypatch)

    async def fake_fetch(_code, _verifier, nonce, *_config):
        return {
            "sub": "google-user-123",
            "email": "Researcher@example.com",
            "email_verified": True,
            "name": "Researcher",
            "nonce": nonce,
        }

    monkeypatch.setattr(auth, "_fetch_google_identity", fake_fetch)
    response = client.get(
        f"/api/auth/google/callback?code=authorization-code&state={query['state'][0]}",
        follow_redirects=False,
    )

    assert response.status_code == 303
    assert response.headers["location"] == "http://localhost:3000/research"
    assert client.get("/api/auth/me").json()["email"] == "researcher@example.com"

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.google_sub == "google-user-123"))
        assert user is not None
        assert user.full_name == "Researcher"
        assert user.hashed_password


def test_google_start_uses_state_and_pkce(client, monkeypatch):
    response, query = start_google(client, monkeypatch)

    assert response.status_code == 302
    assert query["code_challenge_method"] == ["S256"]
    assert query["state"][0] == client.cookies.get(auth.GOOGLE_STATE_COOKIE)
    assert client.cookies.get(auth.GOOGLE_VERIFIER_COOKIE)
    assert client.cookies.get(auth.GOOGLE_NONCE_COOKIE)


def test_google_callback_rejects_mismatched_state(client, monkeypatch):
    start_google(client, monkeypatch)

    response = client.get(
        "/api/auth/google/callback?code=authorization-code&state=incorrect",
        follow_redirects=False,
    )

    assert response.status_code == 303
    assert response.headers["location"] == "http://localhost:3000/login?auth_error=google_state"
    assert client.get("/api/auth/me").status_code == 401


def test_google_can_link_existing_user_with_verified_email(client, monkeypatch):
    register(client, email="researcher@example.com")
    _, query = start_google(client, monkeypatch)

    async def fake_fetch(_code, _verifier, nonce, *_config):
        return {
            "sub": "google-user-456",
            "email": "researcher@example.com",
            "email_verified": True,
            "name": "Researcher",
            "nonce": nonce,
        }

    monkeypatch.setattr(auth, "_fetch_google_identity", fake_fetch)
    response = client.get(
        f"/api/auth/google/callback?code=authorization-code&state={query['state'][0]}",
        follow_redirects=False,
    )

    assert response.status_code == 303
    assert client.get("/api/auth/me").json()["email"] == "researcher@example.com"
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == "researcher@example.com"))
        assert user is not None
        assert user.google_sub == "google-user-456"
        assert auth.verify_password("password123", user.hashed_password)


def test_google_start_returns_to_login_when_not_configured(client, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLIENT_SECRET", raising=False)
    monkeypatch.delenv("GOOGLE_REDIRECT_URI", raising=False)
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:3000")

    response = client.get("/api/auth/google/start", follow_redirects=False)

    assert response.status_code == 303
    assert response.headers["location"] == "http://localhost:3000/login?auth_error=google_not_configured"


@pytest.mark.asyncio
async def test_google_token_exchange_rejects_non_object_response(monkeypatch):
    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return []

    class FakeClient:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, *_args, **_kwargs):
            return FakeResponse()

    monkeypatch.setattr(auth.httpx, "AsyncClient", lambda **_kwargs: FakeClient())

    with pytest.raises(auth.GoogleOAuthError, match="JSON object"):
        await auth._fetch_google_identity("code", "verifier", "nonce", "id", "secret", "redirect")
