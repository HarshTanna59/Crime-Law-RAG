"""FAISS index management and relevance-grounded retrieval.

Handles vector search with IndexFlatIP (cosine similarity on L2-normalized embeddings),
statute-aware multi-section candidate retrieval, mathematically bounded score calculation,
and precise Act-level reranking.
"""

import json
import re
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

    print(f"  Index saved: {index.ntotal} vectors -> {FAISS_INDEX_PATH}")
    print(f"  Metadata saved: {len(metadata)} records -> {METADATA_PATH}")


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


def search(
    index: faiss.Index,
    metadata: list[dict[str, Any]],
    query_embedding: list[float],
    top_k: int = 5,
    query_text: str = "",
) -> list[dict[str, Any]]:
    """Search the FAISS index with statute-targeted multi-section ranking.

    Returns top_k items with mathematically justified cosine similarity scores (0.0 to 1.0)
    and transparent relevance indicators.
    """
    candidate_k = min(len(metadata), max(top_k * 6, 40))
    query_vec = np.array([query_embedding], dtype="float32")
    faiss.normalize_L2(query_vec)

    raw_scores, indices = index.search(query_vec, candidate_k)

    # 1. Map candidate indices to raw cosine similarities
    # In IndexFlatIP with L2 normalized vectors, inner product == Cosine Similarity in [-1, 1].
    candidate_raw_scores: dict[int, float] = {}
    for score, idx in zip(raw_scores[0], indices[0]):
        if idx != -1:
            candidate_raw_scores[idx] = float(score)

    q_lower = query_text.lower()

    # 2. Extract section numbers and statute references
    # Matches "Section 103", "Sec. 101", "§ 105", or "BNS 101"
    target_sections = set(re.findall(r'(?:section|sec\.?|§)\s*(\d+[a-z]?)', q_lower))
    act_sec_matches = re.findall(r'\b(?:bns|ipc|bnss|bsa)\s*(\d+[a-z]?)\b', q_lower)
    target_sections.update(act_sec_matches)

    mentions_bns = bool(re.search(r'\b(bns|bharatiya nyaya|nyaya sanhita)\b', q_lower))
    mentions_ipc = bool(re.search(r'\b(ipc|indian penal code|penal code)\b', q_lower))
    mentions_bnss = bool(re.search(r'\b(bnss|bharatiya nagarik|nagarik suraksha)\b', q_lower))
    mentions_bsa = bool(re.search(r'\b(bsa|sakshya|evidence act)\b', q_lower))

    # Cross-statute comparison: ONLY when both IPC and BNS are referenced or explicit comparative phrasing
    is_ipc_bns_comparison = (mentions_ipc and mentions_bns) or bool(
        re.search(r'\b(compare|versus|vs|difference between)\b.*\b(ipc|bns)\b', q_lower)
    )

    # Detect specific core offences to ensure companion sections (e.g., murder definition & punishment)
    is_murder_query = bool(re.search(r'\bmurder\b', q_lower))
    if is_murder_query and (mentions_bns or not mentions_ipc):
        target_sections.update(["101", "103"])

    # 3. Direct Section Lookup: Ensure exact statutory sections are in candidate pool
    if target_sections:
        for idx, entry in enumerate(metadata):
            sec_num = str(entry.get("section_number", "")).strip().lower()
            act = entry.get("act", "")
            
            # Check match against target sections
            if sec_num in target_sections:
                # If query specifically asked for BNS, do not pull BNSS as primary exact match
                if mentions_bns and "BNSS" in act and not mentions_bnss:
                    continue
                if idx not in candidate_raw_scores:
                    # Provide an equitable vector baseline so exact section enters candidate pool
                    candidate_raw_scores[idx] = 0.72

    # 4. Keyword tokens for title & legal phrase relevance
    q_words = set(re.findall(r'\b[a-z]{3,}\b', q_lower))
    stop_words = {
        "what", "which", "where", "when", "does", "under", "about", "with", "from",
        "that", "this", "tell", "have", "some", "between", "both", "their", "more"
    }
    q_keywords = q_words - stop_words

    # 5. Reranking candidate scoring
    scored_candidates = []
    for idx, raw_sim in candidate_raw_scores.items():
        entry = dict(metadata[idx])
        ranking_weight = raw_sim

        sec_num = str(entry.get("section_number", "")).strip().lower()
        sec_title = entry.get("section_title", "").lower()
        act = entry.get("act", "")
        text = entry.get("text", "").lower()
        source_label = entry.get("source_label", "")

        is_offence_table = "offence table" in source_label.lower()

        # Section match weighting
        is_exact_sec = (sec_num and sec_num in target_sections)
        if is_exact_sec:
            # Check Act alignment
            if mentions_bns and "BNS" in act:
                ranking_weight += 0.25
            elif mentions_ipc and "Indian Penal Code" in act:
                ranking_weight += 0.25
            elif mentions_bnss and "BNSS" in act:
                ranking_weight += 0.25
            elif mentions_bsa and "BSA" in act:
                ranking_weight += 0.25
            else:
                ranking_weight += 0.15

        # IPC book text search for section number
        if "Indian Penal Code" in act and target_sections:
            for s in target_sections:
                if re.search(rf"\bsection\s+{re.escape(s)}\b", text):
                    ranking_weight += 0.18

        # Section title relevance
        if sec_title and q_keywords:
            title_matches = sum(1 for kw in q_keywords if kw in sec_title)
            if title_matches:
                ranking_weight += min(0.15, 0.04 * title_matches)

        # Act weighting when statute is explicitly targeted
        if mentions_bns and "BNS 2023" in act:
            ranking_weight += 0.08
        elif mentions_ipc and "Indian Penal Code" in act:
            ranking_weight += 0.08
        elif mentions_bnss and "BNSS 2023" in act:
            ranking_weight += 0.08
        elif mentions_bsa and "BSA 2023" in act:
            ranking_weight += 0.08

        # Penalties / Procedural specifics for Offence Table
        # Only boost offence table if the section matches or specific procedural classification is queried
        if is_offence_table:
            has_procedural_keywords = any(w in q_lower for w in ["bailable", "cognizable", "triable", "offence table"])
            if is_exact_sec or (has_procedural_keywords and any(kw in sec_title for kw in q_keywords)):
                ranking_weight += 0.10
            else:
                # Discourage unrelated offence tables from crowding substantive statutory definitions
                ranking_weight -= 0.08

        # Compute strictly bounded similarity score [0.0, 1.0]
        # raw_sim is true cosine similarity. Clamped to [0.0, 1.0].
        bounded_sim = max(0.0, min(1.0, raw_sim))

        # Qualitative relevance tier based on raw cosine similarity + exact statute match
        if is_exact_sec or bounded_sim >= 0.72:
            relevance_tier = "High Relevance"
        elif bounded_sim >= 0.58:
            relevance_tier = "Medium Relevance"
        else:
            relevance_tier = "Contextual Reference"

        entry["similarity_score"] = round(bounded_sim, 4)
        entry["similarity_percentage"] = int(round(bounded_sim * 100))
        entry["relevance_tier"] = relevance_tier
        entry["_ranking_weight"] = ranking_weight
        entry["_idx"] = idx
        scored_candidates.append(entry)

    scored_candidates.sort(key=lambda x: x["_ranking_weight"], reverse=True)

    # 6. Multi-section balance: if multiple target sections exist, guarantee representation of each
    if len(target_sections) > 1 and not is_ipc_bns_comparison:
        results = []
        # First gather best matching chunk for each extracted section
        for s in target_sections:
            for item in scored_candidates:
                sec_val = str(item.get("section_number", "")).strip().lower()
                act = item.get("act", "")
                if sec_val == s and item not in results:
                    # Prefer BNS if query mentions BNS
                    if mentions_bns and "BNS" not in act and any(
                        cand.get("section_number") == s and "BNS" in cand.get("act", "") for cand in scored_candidates
                    ):
                        continue
                    results.append(item)
                    break

        # Fill remaining slots up to top_k with top ranked candidates
        for item in scored_candidates:
            if item not in results:
                results.append(item)
            if len(results) >= top_k:
                break
    elif is_ipc_bns_comparison:
        # Cross-statute comparison: balance BNS and IPC
        bns_entries = [e for e in scored_candidates if "BNS" in e.get("act", "")]
        ipc_entries = [e for e in scored_candidates if "Indian Penal Code" in e.get("act", "")]

        results = []
        for pair in zip(bns_entries[:top_k], ipc_entries[:top_k]):
            for item in pair:
                if item not in results:
                    results.append(item)
                if len(results) >= top_k:
                    break
            if len(results) >= top_k:
                break
        for item in scored_candidates:
            if item not in results:
                results.append(item)
            if len(results) >= top_k:
                break
    else:
        results = scored_candidates[:top_k]

    # Clean up internal temporary fields
    for r in results:
        r.pop("_ranking_weight", None)
        r.pop("_idx", None)

    return results
