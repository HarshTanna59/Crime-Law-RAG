"""Evaluation script — tests the RAG pipeline with questions derived from real indexed content."""

import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.retrieval import load_index
from backend.rag import ask


# Questions derived from the REAL data files:
# - BNS 2023 sections (bns_sections.json)
# - BNSS 2023 sections (bnss_sections.json)
# - BSA 2023 sections (bsa_sections.json)
# - BNS indepth offence table (BNS_indepth.jsonl)
# - Indian Penal Code 1860 PDF

EVAL_QUESTIONS = [
    {
        "question": "What is the punishment for murder under BNS 2023?",
        "expected_keywords": ["death", "imprisonment for life", "101", "103"],
        "source_hint": "BNS 2023",
    },
    {
        "question": "What does Section 1 of BNS 2023 say about the title and application of the act?",
        "expected_keywords": ["Bharatiya Nyaya Sanhita", "commencement", "application"],
        "source_hint": "BNS 2023",
    },
    {
        "question": "What are the provisions for theft under BNS 2023?",
        "expected_keywords": ["theft", "moveable property", "dishonest"],
        "source_hint": "BNS 2023",
    },
    {
        "question": "When can police arrest a person without warrant under BNSS 2023?",
        "expected_keywords": ["arrest", "police", "warrant"],
        "source_hint": "BNSS",
    },
    {
        "question": "What does BSA 2023 say about relevance of facts?",
        "expected_keywords": ["relevant", "fact", "evidence"],
        "source_hint": "BSA 2023",
    },
    {
        "question": "Is the offence of abetment cognizable under BNS?",
        "expected_keywords": ["abetment", "cognizable", "non-cognizable"],
        "source_hint": "BNS 2023",
    },
    {
        "question": "What does the Indian Penal Code say about Section 302 murder?",
        "expected_keywords": ["murder", "death", "imprisonment"],
        "source_hint": "Indian Penal Code 1860",
    },
    {
        "question": "What is the definition of 'offence' under BNS 2023?",
        "expected_keywords": ["offence", "punishable", "Sanhita"],
        "source_hint": "BNS 2023",
    },
]


def evaluate():
    print("=" * 60)
    print("  Indian Law RAG — Evaluation")
    print("=" * 60)
    print()

    index, metadata = load_index()
    print(f"Loaded index: {index.ntotal} vectors\n")

    total = len(EVAL_QUESTIONS)
    passed = 0
    results = []

    for i, eq in enumerate(EVAL_QUESTIONS, 1):
        question = eq["question"]
        expected = eq["expected_keywords"]
        source_hint = eq["source_hint"]

        print(f"[{i}/{total}] {question}")

        result = ask(question, index, metadata, top_k=5)
        answer = result["answer"].lower()
        sources = result["sources"]

        # Check keywords
        found_keywords = [kw for kw in expected if kw.lower() in answer]
        keyword_score = len(found_keywords) / len(expected)

        # Check source relevance
        source_relevant = any(source_hint.lower() in s.get("source_label", "").lower() or
                             source_hint.lower() in s.get("act", "").lower() or
                             source_hint.lower() in s.get("source_file", "").lower()
                             for s in sources)

        # Check not insufficient
        is_answered = "insufficient evidence" not in answer

        test_passed = keyword_score >= 0.5 and source_relevant and is_answered
        if test_passed:
            passed += 1

        status = "PASS" if test_passed else "FAIL"
        print(f"  Status: {status}")
        print(f"  Keywords matched: {len(found_keywords)}/{len(expected)} ({found_keywords})")
        print(f"  Source relevant: {source_relevant}")
        print(f"  Answered: {is_answered}")
        print(f"  Answer preview: {result['answer'][:150]}…")
        print()

        results.append({
            "question": question,
            "passed": test_passed,
            "keyword_score": keyword_score,
            "source_relevant": source_relevant,
            "is_answered": is_answered,
        })

    print("=" * 60)
    print(f"  Results: {passed}/{total} passed ({100*passed/total:.0f}%)")
    print("=" * 60)

    return results


if __name__ == "__main__":
    evaluate()
