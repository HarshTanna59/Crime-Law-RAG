"""FAISS index management: build, save, load, and search."""

import json
from pathlib import Path
from typing import Any

import numpy as np
import faiss

from backend.config import FAISS_INDEX_PATH, METADATA_PATH, EMBEDDING_DIMENSION, INDEX_DIR


def build_index(embeddings: list[list[float]], metadata: list[dict[str, Any]]) -> None:
    """Build a FAISS FlatIP index and persist to disk."""
    INDEX_DIR.mkdir(parents=True, exist_ok=True)

    vectors = np.array(embeddings, dtype="float32")
    # Normalize for cosine similarity via inner product
    faiss.normalize_L2(vectors)

    index = faiss.IndexFlatIP(EMBEDDING_DIMENSION)
    index.add(vectors)

    faiss.write_index(index, str(FAISS_INDEX_PATH))

    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=1)

    print(f"  Index saved: {index.ntotal} vectors → {FAISS_INDEX_PATH}")
    print(f"  Metadata saved: {len(metadata)} records → {METADATA_PATH}")


def load_index() -> tuple[faiss.Index, list[dict[str, Any]]]:
    """Load the persisted FAISS index and metadata."""
    if not FAISS_INDEX_PATH.exists():
        raise FileNotFoundError(f"FAISS index not found at {FAISS_INDEX_PATH}. Run build_index first.")
    if not METADATA_PATH.exists():
        raise FileNotFoundError(f"Metadata not found at {METADATA_PATH}. Run build_index first.")

    index = faiss.read_index(str(FAISS_INDEX_PATH))

    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    return index, metadata


import re

def search(
    index: faiss.Index,
    metadata: list[dict[str, Any]],
    query_embedding: list[float],
    top_k: int = 5,
    query_text: str = "",
) -> list[dict[str, Any]]:
    """Search the index and return top_k results with metadata and scores.
    
    Includes hybrid section boosting, act targeting, and comparison retrieval.
    """
    # 1. Base vector search on a larger candidate pool
    candidate_k = min(len(metadata), max(top_k * 5, 30))
    query_vec = np.array([query_embedding], dtype="float32")
    faiss.normalize_L2(query_vec)

    scores, indices = index.search(query_vec, candidate_k)

    # Map candidate indices to their vector similarity scores
    candidate_scores: dict[int, float] = {}
    for score, idx in zip(scores[0], indices[0]):
        if idx != -1:
            candidate_scores[idx] = float(score)

    # 2. Extract section references and targeted Acts from query_text
    q_lower = query_text.lower()
    
    # Extract sections like "Section 103", "Sec 302", "§ 1", or "BNS 103"
    target_sections = set(re.findall(r'(?:section|sec\.?|§)\s*(\d+[a-z]?)', q_lower))
    act_sec_matches = re.findall(r'\b(?:bns|ipc|bnss|bsa)\s*(\d+[a-z]?)\b', q_lower)
    target_sections.update(act_sec_matches)

    # Detect statutes mentioned
    mentions_bns = bool(re.search(r'\b(bns|bharatiya nyaya)\b', q_lower))
    mentions_ipc = bool(re.search(r'\b(ipc|indian penal code)\b', q_lower))
    mentions_bnss = bool(re.search(r'\b(bnss|bharatiya nagarik|procedur|arrest|bail)\b', q_lower))
    mentions_bsa = bool(re.search(r'\b(bsa|sakshya|evidence)\b', q_lower))
    is_comparison = (mentions_ipc and mentions_bns) or any(
        w in q_lower for w in ["compare", "comparison", "difference", "versus", "vs", "replaced", "corresponding"]
    )

    # 3. Direct section lookup: ensure exact statutory section chunks are in candidate pool
    if target_sections:
        for idx, entry in enumerate(metadata):
            sec_num = str(entry.get("section_number", "")).strip().lower()
            matched = sec_num in target_sections
            if not matched and "Indian Penal Code" in entry.get("act", ""):
                t = entry.get("text", "")
                matched = any(re.search(rf"\b{re.escape(s)}\b", t) for s in target_sections)
            if matched:
                if idx not in candidate_scores:
                    candidate_scores[idx] = 0.75  # Strong baseline for exact section match

    # 4. Keyword tokens for text/title boosting
    q_words = set(re.findall(r'\b[a-z]{3,}\b', q_lower))
    stop_words = {"what", "which", "where", "when", "does", "under", "about", "with", "from", "that", "this", "tell"}
    q_keywords = q_words - stop_words

    # 5. Score and re-rank candidates
    scored_candidates = []
    for idx, sim_score in candidate_scores.items():
        entry = dict(metadata[idx])
        final_score = sim_score

        sec_num = str(entry.get("section_number", "")).strip().lower()
        sec_title = entry.get("section_title", "").lower()
        act = entry.get("act", "")
        text = entry.get("text", "").lower()

        # Boost exact section number match (in metadata or IPC text)
        is_exact_sec = (sec_num and sec_num in target_sections) or (
            "Indian Penal Code" in act and any(re.search(rf"\b{re.escape(s)}\b", text) for s in target_sections)
        )
        if is_exact_sec:
            final_score += 0.22


        # Boost section title keyword matches
        if sec_title and q_keywords:
            title_matches = sum(1 for kw in q_keywords if kw in sec_title)
            if title_matches:
                final_score += min(0.15, 0.05 * title_matches)

        # Boost Act relevance
        if mentions_bns and "BNS" in act:
            final_score += 0.06
        elif mentions_ipc and "Indian Penal Code" in act:
            final_score += 0.06
        elif mentions_bnss and "BNSS" in act:
            final_score += 0.06
        elif mentions_bsa and "BSA" in act:
            final_score += 0.06

        # Boost offence table when procedural / bailable / cognizable / punishment is queried
        if any(w in q_lower for w in ["bailable", "cognizable", "triable", "punishment", "offence table"]):
            if "Offence Table" in entry.get("source_label", ""):
                final_score += 0.10

        entry["similarity_score"] = round(float(final_score), 4)
        entry["_orig_score"] = sim_score
        entry["_idx"] = idx
        scored_candidates.append(entry)

    scored_candidates.sort(key=lambda x: x["similarity_score"], reverse=True)

    # 6. If comparison question, balance BNS and IPC representation
    if is_comparison:
        bns_entries = [e for e in scored_candidates if "BNS" in e.get("act", "")]
        ipc_entries = [e for e in scored_candidates if "Indian Penal Code" in e.get("act", "")]
        other_entries = [e for e in scored_candidates if e not in bns_entries and e not in ipc_entries]

        results = []
        # Take best from both
        for pair in zip(bns_entries[:top_k], ipc_entries[:top_k]):
            for item in pair:
                if item not in results:
                    results.append(item)
                if len(results) >= top_k:
                    break
            if len(results) >= top_k:
                break
        # Fill remaining slots if needed
        for item in scored_candidates:
            if item not in results:
                results.append(item)
            if len(results) >= top_k:
                break
    else:
        results = scored_candidates[:top_k]

    # Clean up internal temporary fields
    for r in results:
        r.pop("_orig_score", None)
        r.pop("_idx", None)

    return results

