from __future__ import annotations

import os
import time
from collections.abc import AsyncGenerator

from google import genai
from google.genai import types
from dotenv import load_dotenv

from .schemas import Paper

load_dotenv()

_model_cache: dict[str, tuple[float, list[str]]] = {}
MODEL_CACHE_TTL_SECONDS = 60 * 60
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")

def _get_api_keys() -> list[str]:
    keys = [key.strip() for key in os.getenv("GOOGLE_API_KEYS", "").split(",") if key.strip()]
    if keys:
        return keys

    single_key = os.getenv("GOOGLE_API_KEY", "").strip()
    return [single_key] if single_key else []

def _format_papers(papers: list[Paper]) -> str:
    blocks: list[str] = []
    for index, paper in enumerate(papers, start=1):
        authors = ", ".join(paper.authors) if paper.authors else "Unknown authors"
        year = paper.year if paper.year is not None else "n.d."
        blocks.append(
            f"[{index}] {paper.title} ({year})\n"
            f"Authors: {authors}\n"
            f"Summary: {paper.summary}"
        )
    return "\n\n".join(blocks)


async def get_cached_models(api_key: str) -> list[str]:
    now = time.monotonic()
    cached = _model_cache.get(api_key)
    if cached is not None and now - cached[0] < MODEL_CACHE_TTL_SECONDS:
        return cached[1]

    client = genai.Client(api_key=api_key)
    try:
        models = [
            model.name
            for model in client.models.list()
            if model.name
            and "generateContent" in (model.supported_actions or [])
            and model.name.rsplit("/", 1)[-1].lower() == GEMINI_MODEL.lower()
        ]
    finally:
        client.close()
    if not models:
        print(f"[review] Model '{GEMINI_MODEL}' was not listed for this key; trying it directly")
        models = [GEMINI_MODEL]
    _model_cache[api_key] = (now, models)
    return models
async def generate_literature_review(
    query: str, papers: list[Paper]
) -> AsyncGenerator[str, None]:
    api_keys = _get_api_keys()
    if not api_keys:
        yield "Literature review is temporarily unavailable. Please view the sources below."
        return

    system_instruction = (
        "You are an academic research assistant. Write a concise, cited literature "
        "review based only on the provided papers. Cite papers inline as [1], [2], "
        "matching the numbered list. Do not invent papers, findings, or citations. "
        "If an abstract is missing, say so rather than guessing. End with a short "
        "synthesis of gaps or open questions."
    )

    prompt = f"Research query: {query}\n\nPapers:\n{_format_papers(papers)}\n\nWrite a literature review that cites these sources."
    started = False
    for key_index, current_key in enumerate(api_keys, start=1):
        try:
            available_models = await get_cached_models(current_key)
        except Exception as error:
            print(f"Gemini key {key_index} could not list models; trying the next key: {error}")
            continue
        client = genai.Client(api_key=current_key)
        try:
            for model_name in available_models:
                try:
                    stream = client.aio.models.generate_content_stream(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            system_instruction=system_instruction,
                            temperature=0.3,
                        ),
                    )
                    async for response in stream:
                        text = getattr(response, "text", "")
                        if text:
                            started = True
                            yield text
                    return
                except Exception as error:
                    if started:
                        print(f"Model {model_name} failed mid-stream: {error}")
                        yield "\n\n[The review was interrupted. Please try again.]"
                        return
                    print(f"Model {model_name} failed on Key {key_index}, trying next: {error}")
                    continue
        finally:
            await client.aio.aclose()
            client.close()

    yield "Literature review is temporarily unavailable due to high API demand. Please view the sources below."