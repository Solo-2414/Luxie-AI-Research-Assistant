import os
import tempfile

_db_file = os.path.join(tempfile.mkdtemp(), "test.db")
# Set before the app imports so .env values (Supabase, Redis) are never used by tests.
os.environ["DATABASE_URL"] = f"sqlite:///{_db_file}"
os.environ["REDIS_URL"] = ""
os.environ["GOOGLE_API_KEYS"] = ""
os.environ["GOOGLE_API_KEY"] = ""
os.environ["SECRET_KEY"] = "test-secret-key-that-is-long-enough-for-hs256"
os.environ["COOKIE_SECURE"] = "false"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.limiter import limiter
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    limiter.reset()
    with TestClient(app) as test_client:
        yield test_client


def register(client: TestClient, email: str = "user@example.com", password: str = "password123"):
    return client.post("/api/auth/register", json={"email": email, "password": password})
