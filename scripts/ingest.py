"""Ingest all data sources and display summary."""

import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.ingestion import ingest_all


def main():
    print("=" * 60)
    print("  Indian Law RAG — Data Ingestion")
    print("=" * 60)
    print()
    chunks = ingest_all()
    print()
    print("Sample chunk:")
    if chunks:
        c = chunks[0]
        for k, v in c.items():
            if k == "text":
                print(f"  {k}: {str(v)[:120]}…")
            else:
                print(f"  {k}: {v}")
    print()
    print("Done. Use build_index.py to embed and index these chunks.")


if __name__ == "__main__":
    main()
