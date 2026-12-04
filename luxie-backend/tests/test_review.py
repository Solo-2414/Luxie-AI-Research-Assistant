import json
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app import main as app_main
from app import review
from app.schemas import Paper, ResearchRequest


def test_research_query_is_limited_to_500_characters():
    assert len(ResearchRequest(query="a" * 500).query) == 500
    with pytest.raises(ValidationError):
        ResearchRequest(query="a" * 501)


def test_research_request_validates_year_range():
    with pytest.raises(ValidationError):
        ResearchRequest(query="test", start_year=2025, end_year=2020)
    with pytest.raises(ValidationError):
        ResearchRequest(query="test", start_year=1800)


def test_research_stream_emits_additive_status_events(client, monkeypatch):
    registration = client.post(
        "/api/auth/register",
        json={"email": "researcher@example.com", "password": "password123"},
    )
    assert registration.status_code == 201
    paper = Paper(title="Test paper", authors=[], summary="Summary")

    async def fake_search(**_kwargs):
        return [paper], None, {"OpenAlex": 1}

    async def fake_review(_query, _papers):
        yield "Review text"

    monkeypatch.setattr(app_main, "cached_search_papers", fake_search)
    monkeypatch.setattr(app_main, "generate_literature_review", fake_review)

    response = client.post("/api/research?limit=8", json={"query": "test query"})
    events = [
        json.loads(line.removeprefix("data: "))
        for line in response.text.splitlines()
        if line.startswith("data: ")
    ]

    assert response.status_code == 200
    assert [(event["type"], event.get("stage")) for event in events] == [
        ("status", "searching"),
        ("status", "ranking"),
        ("papers", None),
        ("status", "writing"),
        ("text", None),
        ("done", None),
    ]
    assert client.get("/api/history").json()[0]["query"] == "test query"


@pytest.mark.asyncio
async def test_literature_review_streams_with_google_genai(monkeypatch):
    class FakeModels:
        async def generate_content_stream(self, *, model, contents, config):
            assert model == "gemini-test"
            assert "Research query: test query" in contents
            assert config.temperature == 0.3

            async def responses():
                yield SimpleNamespace(text="Review ")
                yield SimpleNamespace(text="text")

            return responses()

    class FakeAio:
        models = FakeModels()

        async def aclose(self):
            pass

    class FakeClient:
        aio = FakeAio()

        def __init__(self, *, api_key):
            assert api_key == "test-key"

        def close(self):
            pass

    async def get_models(_api_key):
        return ["gemini-test"]

    monkeypatch.setattr(review, "_get_api_keys", lambda: ["test-key"])
    monkeypatch.setattr(review, "get_cached_models", get_models)
    monkeypatch.setattr(review.genai, "Client", FakeClient)
    paper = Paper(title="Test paper", authors=[], summary="Summary")

    chunks = [chunk async for chunk in review.generate_literature_review("test query", [paper])]

    assert chunks == ["Review ", "text"]


@pytest.mark.asyncio
async def test_startup_warns_when_configured_gemini_model_is_not_listed(monkeypatch, capsys):
    monkeypatch.setattr(review, "_get_api_keys", lambda: ["test-key"])
    monkeypatch.setattr(review, "_list_generation_models", lambda _api_key: ["models/other-model"])

    await review.warn_if_gemini_model_unavailable()

    assert f"WARNING: Gemini model '{review.GEMINI_MODEL}' was not found" in capsys.readouterr().out


@pytest.mark.asyncio
async def test_startup_skips_gemini_model_check_without_api_keys(monkeypatch, capsys):
    monkeypatch.setattr(review, "_get_api_keys", lambda: [])
    monkeypatch.setattr(
        review,
        "_list_generation_models",
        lambda _api_key: pytest.fail("model listing should be skipped"),
    )

    await review.warn_if_gemini_model_unavailable()

    assert capsys.readouterr().out == ""
