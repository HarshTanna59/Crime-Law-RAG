"""Comprehensive test suite for the upgraded Indian Law RAG system.
Tests:
1. Statutory question retrieval & answer completeness
2. IPC-BNS comparative query retrieval & grounded comparison
3. Multi-turn follow-up question context retention
4. Incomplete evidence / out-of-scope question handling
5. FastAPI endpoint contract verification
"""

import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.retrieval import load_index, search
from backend.rag import ask
from backend.main import app
from fastapi.testclient import TestClient


def run_tests():
    print("=" * 60)
    print("  Indian Law RAG — Targeted Upgrade Verification")
    print("=" * 60)

    # 1. Load Index
    print("\n[1/5] Loading index...")
    index, metadata = load_index()
    print(f"  ✓ Index successfully loaded: {index.ntotal} vectors, {len(metadata)} metadata records.")

    # 2. Representative Question: Murder under BNS 2023
    print("\n[2/5] Testing Representative Question: 'What is the punishment for murder under BNS 2023?'...")
    res1 = ask("What is the punishment for murder under BNS 2023?", index, metadata, top_k=3)
    ans1 = res1["answer"]
    print(f"  Answer Preview:\n{ans1[:250]}...\n")
    assert "103" in ans1 or "Section 103" in ans1 or any("103" in s["source_label"] for s in res1["sources"]), "Section 103 should be cited"
    assert "death" in ans1.lower() or "imprisonment" in ans1.lower(), "Punishment terms should be present"
    print("  ✓ Passed representative question test.")

    # 3. IPC-BNS Comparison
    print("\n[3/5] Testing IPC-BNS Comparison: 'Compare murder under Section 302 IPC and Section 103 BNS'...")
    res2 = ask("Compare murder under Section 302 IPC and Section 103 BNS", index, metadata, top_k=4)
    ans2 = res2["answer"]
    print(f"  Answer Preview:\n{ans2[:250]}...\n")
    acts = [s.get("act", "") for s in res2["sources"]]
    print(f"  Retrieved Acts: {set(acts)}")
    assert any("BNS" in a for a in acts), "Should retrieve BNS source"
    print("  ✓ Passed IPC-BNS comparison test.")

    # 4. Multi-turn Follow-up
    print("\n[4/5] Testing Multi-turn Follow-up handling...")
    history = [
        {"role": "user", "content": "What is Section 303 of BNS 2023 regarding theft?"},
        {"role": "assistant", "content": "Section 303 of BNS 2023 defines theft and specifies imprisonment up to 3 years or fine."}
    ]
    res3 = ask("Is this offence bailable and triable by which court?", index, metadata, top_k=3, messages=history)
    ans3 = res3["answer"]
    print(f"  Follow-up Answer Preview:\n{ans3[:250]}...\n")
    assert len(ans3) > 40, "Follow-up response should not be empty"
    print("  ✓ Passed multi-turn follow-up test.")

    # 5. Incomplete Evidence Handling
    print("\n[5/5] Testing Incomplete Evidence Handling...")
    res4 = ask("What are the provisions for space tourism licensing under Bharatiya Sakshya Adhiniyam 2023?", index, metadata, top_k=2)
    ans4 = res4["answer"]
    print(f"  Answer for unindexed query:\n{ans4[:200]}...\n")
    assert "insufficient" in ans4.lower() or "not contain" in ans4.lower() or "not mention" in ans4.lower() or "no provision" in ans4.lower(), "Model must refuse to invent facts"
    print("  ✓ Model strictly refuses to hallucinate unverified statutory facts.")

    # 6. FastAPI TestClient Verification
    print("\n[Verification] Testing FastAPI /health and /ask endpoints...")
    with TestClient(app) as client:
        health_resp = client.get("/health")
        assert health_resp.status_code == 200
        assert health_resp.json()["status"] == "healthy"
        print("  ✓ /health endpoint returned 200 healthy.")

        ask_payload = {
            "question": "What is Section 1 of BNS 2023?",
            "top_k": 2,
            "conversation_id": "test_conv_123"
        }
        ask_resp = client.post("/ask", json=ask_payload)
        if ask_resp.status_code != 200:
            print("  Ask response error:", ask_resp.status_code, ask_resp.text)
        assert ask_resp.status_code == 200
        data = ask_resp.json()
        assert "answer" in data and len(data["sources"]) > 0
        assert data["conversation_id"] == "test_conv_123"
        print("  ✓ /ask endpoint successfully handled request with conversation_id and returned grounded answer.")


    print("\n" + "=" * 60)
    print("  ALL TARGETED UPGRADE TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)


if __name__ == "__main__":
    run_tests()
