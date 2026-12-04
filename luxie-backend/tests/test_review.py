from types import SimpleNamespace

import pytest

from app import review
from app.schemas import Paper


@pytest.mark.asyncio
async def test_literature_review_streams_with_google_genai(monkeypatch):
    class FakeModels:
        async def generate_content_stream(self, *, model, contents, config):
            assert model == "gemini-test"
            assert "Research query: test query" in contents
            assert config.temperature == 0.3
            yield SimpleNamespace(text="Review ")
            yield SimpleNamespace(text="text")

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
