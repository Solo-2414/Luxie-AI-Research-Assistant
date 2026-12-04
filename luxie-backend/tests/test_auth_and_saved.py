from conftest import register


def test_register_login_and_session(client):
    assert register(client).status_code == 201
    assert client.get("/api/auth/me").json()["email"] == "user@example.com"

    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401

    assert client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"}).status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_wrong_password_and_duplicate_email(client):
    register(client)
    bad = client.post("/api/auth/login", json={"email": "user@example.com", "password": "wrong-password"})
    assert bad.status_code == 401
    assert register(client).status_code == 409


def test_logout_revokes_previously_issued_token(client):
    register(client)
    stolen = client.cookies.get("access_token")
    client.post("/api/auth/logout")
    client.cookies.set("access_token", stolen)
    assert client.get("/api/auth/me").status_code == 401


def test_untrusted_origin_cannot_use_cookie_authenticated_write(client):
    register(client)

    response = client.post(
        "/api/auth/logout",
        headers={"Origin": "https://attacker.vercel.app"},
    )

    assert response.status_code == 403
    assert client.get("/api/auth/me").status_code == 200


def test_login_is_rate_limited(client):
    register(client)
    codes = [
        client.post("/api/auth/login", json={"email": "user@example.com", "password": "wrong-password"}).status_code
        for _ in range(12)
    ]
    assert codes[-1] == 429


def test_research_rejects_unsupported_sort_order(client):
    response = client.post("/api/research?sort_by=unsupported", json={"query": "test"})

    assert response.status_code == 422


def test_saved_research_is_private_per_user(client):
    register(client, "a@example.com")
    payload = {"query": "q", "review_text": "text", "papers": [{"title": "T", "authors": ["A"], "summary": "S"}]}
    created = client.post("/api/saved", json=payload)
    assert created.status_code == 201
    item_id = created.json()["id"]
    assert client.get(f"/api/saved/{item_id}").json()["papers"][0]["title"] == "T"
    summary = client.get("/api/saved").json()[0]
    assert summary["id"] == item_id
    assert summary["paper_count"] == 1
    assert summary["review_excerpt"] == "text"

    client.post("/api/auth/logout")
    register(client, "b@example.com")
    assert client.get(f"/api/saved/{item_id}").status_code == 404
    assert client.get("/api/saved").json() == []
    assert client.delete(f"/api/saved/{item_id}").status_code == 404
