"""Build or inspect the FAISS index from ingested legal data using Gemini embeddings."""

import sys
import argparse
from pathlib import Path
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.ingestion import ingest_all
from backend.embeddings import embed_texts
from backend.retrieval import build_index
from backend.config import INDEX_DIR


def main():
    parser = argparse.ArgumentParser(description="Build or inspect the Indian Law RAG FAISS index.")
    parser.add_argument("--inspect", action="store_true", help="Ingest and inspect sample chunks without embedding or rebuilding index")
    args = parser.parse_args()

    print("=" * 60)
    print("  Indian Law RAG — Ingestion & FAISS Index Builder")
    print("=" * 60)
    print()

    # 1. Ingest
    print("[1/3] Ingesting legal data …")
    chunks = ingest_all()
    if not chunks:
        print("ERROR: No chunks ingested. Check data directory.")
        sys.exit(1)

    if args.inspect:
        print("\n[Inspection Mode] Sample chunk:")
        sample = chunks[0]
        for k, v in sample.items():
            if k == "text":
                print(f"  {k}: {str(v)[:140]}…")
            else:
                print(f"  {k}: {v}")
        print(f"\nTotal ingested chunks: {len(chunks)}. Index build skipped (--inspect).")
        return

    INDEX_DIR.mkdir(parents=True, exist_ok=True)
    cache_path = INDEX_DIR / "embeddings_cache.npy"

    # 2. Embed
    texts = [c["text"] for c in chunks]
    total = len(texts)
    embeddings = None

    if cache_path.exists():
        try:
            cached = np.load(str(cache_path))
            if len(cached) == total:
                print(f"\n[2/3] Using cached embeddings: {len(cached)} vectors of dim {cached.shape[1]}")
                embeddings = cached.tolist()
        except Exception:
            pass

    if embeddings is None:
        print(f"\n[2/3] Embedding {total} chunks with Gemini …")
        embeddings = embed_texts(texts)
        print(f"  Generated {len(embeddings)} embeddings of dim {len(embeddings[0])}")
        np.save(str(cache_path), np.array(embeddings, dtype="float32"))
        print(f"  Cached embeddings saved to {cache_path}")

    # 3. Build index
    print(f"\n[3/3] Building FAISS index …")
    metadata = [dict(c) for c in chunks]
    build_index(embeddings, metadata)
    print("\nDone! FAISS index and metadata are ready.")


if __name__ == "__main__":
    main()
