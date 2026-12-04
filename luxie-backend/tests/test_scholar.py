import httpx
import pytest

from app.scholar import fetch_arxiv, fetch_openalex


@pytest.mark.asyncio
async def test_query_is_url_encoded_for_openalex_and_arxiv():
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json={"results": []})

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        await fetch_openalex(client, "cats&per-page=999#x")
        await fetch_arxiv(client, "cats&max_results=999")

    assert seen[0].url.params["search"] == "cats&per-page=999#x"
    assert seen[0].url.params["per-page"] == "4"
    assert seen[1].url.params["search_query"] == "all:cats&max_results=999"
    assert seen[1].url.params["max_results"] == "4"
