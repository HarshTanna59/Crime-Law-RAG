"""Embedding generation using Gemini embedding models with batching, retries, and rate limiting."""

import time
from typing import Any

import google.generativeai as genai

from backend.config import GEMINI_API_KEY, EMBEDDING_MODEL, EMBEDDING_DIMENSION

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Free/Tier rate limits: 20-30 chunks per batch, with retry backoff
_BATCH_SIZE = 25
_DELAY_BETWEEN_BATCHES = 1.0  # seconds
_MAX_RETRIES = 5


def _embed_batch_with_retry(batch: list[str], task_type: str) -> list[list[float]]:
    """Embeds a single batch with exponential backoff on rate limits."""
    for attempt in range(1, _MAX_RETRIES + 1):
        try:
            result = genai.embed_content(
                model=EMBEDDING_MODEL,
                content=batch,
                task_type=task_type,
            )
            return result["embedding"]
        except Exception as e:
            err_msg = str(e).lower()
            if ("429" in err_msg or "quota" in err_msg or "resource_exhausted" in err_msg or "rate" in err_msg) and attempt < _MAX_RETRIES:
                sleep_s = attempt * 5
                print(f"  [Rate limit encountered, backing off {sleep_s}s (attempt {attempt}/{_MAX_RETRIES})...]", flush=True)
                time.sleep(sleep_s)
            elif attempt < _MAX_RETRIES:
                sleep_s = attempt * 2
                print(f"  [API error: {e}. Retrying in {sleep_s}s...]", flush=True)
                time.sleep(sleep_s)
            else:
                raise


def embed_texts(texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
    """Embed a list of texts using Gemini. Returns list of embedding vectors."""
    all_embeddings: list[list[float]] = []
    total = len(texts)

    for i in range(0, total, _BATCH_SIZE):
        batch = texts[i : i + _BATCH_SIZE]
        batch_embs = _embed_batch_with_retry(batch, task_type=task_type)
        all_embeddings.extend(batch_embs)
        print(f"  [Embedded {min(i + _BATCH_SIZE, total)}/{total} chunks]", flush=True)

        if i + _BATCH_SIZE < total:
            time.sleep(_DELAY_BETWEEN_BATCHES)

    return all_embeddings


def embed_query(query: str) -> list[float]:
    """Embed a single query for retrieval."""
    for attempt in range(1, _MAX_RETRIES + 1):
        try:
            result = genai.embed_content(
                model=EMBEDDING_MODEL,
                content=query,
                task_type="RETRIEVAL_QUERY",
            )
            return result["embedding"]
        except Exception as e:
            err_msg = str(e).lower()
            if ("429" in err_msg or "quota" in err_msg or "resource_exhausted" in err_msg) and attempt < _MAX_RETRIES:
                time.sleep(attempt * 3)
            elif attempt < _MAX_RETRIES:
                time.sleep(attempt * 2)
            else:
                raise
