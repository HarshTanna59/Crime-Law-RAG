import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.retrieval import load_index
from backend.rag import ask

def main():
    print("Testing index loading...")
    index, meta = load_index()
    print(f"Index loaded successfully: {index.ntotal} vectors, {len(meta)} records.")

    test_q = "What is the punishment for murder under BNS 2023?"
    print(f"\nAsking: '{test_q}'")
    res = ask(test_q, index, meta, top_k=3)

    print("\n--- GROUNDED ANSWER ---")
    print(res["answer"])

    print("\n--- RETRIEVED SOURCES ---")
    for s in res["sources"]:
        print(f" • [{s['similarity_score']}] {s['source_label']} | Act: {s['act']} | Sec: {s['section_number']}")

if __name__ == "__main__":
    main()
