"""Data ingestion: parse JSON/JSONL datasets and PDF files into normalized chunks."""

import json
import hashlib
from pathlib import Path
from typing import Any

import pymupdf

from backend.config import (
    BNS_SECTIONS, BNSS_SECTIONS, BSA_SECTIONS, BNS_INDEPTH,
    IPC_PDF, LAW_OF_CRIMES_PDF, CHUNK_MAX_TOKENS, MAX_CHUNKS,
)


def _make_chunk_id(source_file: str, key: str) -> str:
    """Deterministic chunk id from source file + key."""
    raw = f"{source_file}::{key}"
    return hashlib.md5(raw.encode()).hexdigest()[:12]


# ---------------------------------------------------------------------------
# JSON / JSONL loaders
# ---------------------------------------------------------------------------

def _load_section_json(path: Path) -> list[dict[str, Any]]:
    """Load a BNS/BNSS/BSA sections JSON file.

    Each record has: chunk_id, text, section_number, section_title, chapter, act, source_label.
    """
    with open(path, "r", encoding="utf-8") as f:
        records = json.load(f)

    chunks = []
    for rec in records:
        text = rec.get("text", "").strip()
        if not text:
            continue
        act = rec.get("act", "")
        act_short = act.replace(" 2023", "").strip()
        sec_num = str(rec.get("section_number", "")).strip()
        label = f"Dataset → {act_short} → Section {sec_num}" if act_short and sec_num else rec.get("source_label", "")

        chunks.append({
            "chunk_id": rec.get("chunk_id", _make_chunk_id(path.name, sec_num)),
            "text": text,
            "source_type": "dataset",
            "source_file": path.name,
            "source_label": label,
            "act": act,
            "chapter": rec.get("chapter", ""),
            "section_number": sec_num,
            "section_title": rec.get("section_title", ""),
            "subsection": rec.get("subsection", ""),
            "parent_section": rec.get("parent_section", ""),
            "original_text": text,
        })
    return chunks


def _load_bns_indepth(path: Path) -> list[dict[str, Any]]:
    """Load the BNS_indepth.jsonl — offence-punishment table.

    Each line: Section, Offence, Punishment, Cognizable?, Bailable?, Triable By.
    """
    chunks = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            section = str(rec.get("Section", "")).strip()
            offence = rec.get("Offence", "")
            punishment = rec.get("Punishment", "")
            cognizable = rec.get("Cognizable?", "")
            bailable = rec.get("Bailable?", "")
            triable = rec.get("Triable By", "")

            text = (
                f"BNS Section {section}: {offence}\n"
                f"Punishment: {punishment}\n"
                f"Cognizable: {cognizable}\n"
                f"Bailable: {bailable}\n"
                f"Triable By: {triable}"
            )

            chunks.append({
                "chunk_id": _make_chunk_id(path.name, section + offence[:40]),
                "text": text,
                "source_type": "dataset",
                "source_file": path.name,
                "source_label": f"Dataset → BNS → Section {section} (Offence Table)",
                "act": "BNS 2023",
                "chapter": "",
                "section_number": section,
                "section_title": offence[:120],
                "subsection": "",
                "parent_section": "",
                "original_text": text,
            })
    return chunks


# ---------------------------------------------------------------------------
# PDF loader
# ---------------------------------------------------------------------------

def _extract_pdf_pages(path: Path, source_label_prefix: str) -> list[dict[str, Any]]:
    """Extract text page-by-page from a PDF. Skip pages with no text."""
    import re
    doc = pymupdf.open(str(path))
    chunks = []
    current_chapter = ""

    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text().strip()
        if not text or len(text) < 30:
            continue

        # Detect chapter heading if present on page
        ch_match = re.search(r'(CHAPTER\s+[IVXLCDM0-9]+[A-Z]?(?:\s*\n\s*[A-Z\s]+)?)', text)
        if ch_match:
            current_chapter = " ".join(ch_match.group(1).split()[:4])

        chapter_display = current_chapter if current_chapter else source_label_prefix

        # Split very long pages into sub-chunks
        sub_chunks = _split_text(text, CHUNK_MAX_TOKENS)
        for idx, sub_text in enumerate(sub_chunks):
            part_suffix = f" (part {idx+1})" if len(sub_chunks) > 1 else ""
            chunks.append({
                "chunk_id": _make_chunk_id(path.name, f"p{page_num+1}_{idx}"),
                "text": sub_text,
                "source_type": "reference_book",
                "source_file": path.name,
                "source_label": f"Reference Book → {chapter_display} → Page {page_num + 1}{part_suffix}",
                "act": "Indian Penal Code 1860",
                "chapter": current_chapter,
                "section_number": "",
                "section_title": "",
                "subsection": "",
                "parent_section": "",
                "original_text": sub_text,
                "page_number": page_num + 1,
            })
    doc.close()
    return chunks


def _split_text(text: str, max_tokens: int) -> list[str]:
    """Rough split by approximate token count (1 token ≈ 4 chars)."""
    max_chars = max_tokens * 4
    if len(text) <= max_chars:
        return [text]
    parts = []
    while text:
        if len(text) <= max_chars:
            parts.append(text)
            break
        # Try to split at last newline before limit
        split_pos = text.rfind("\n", 0, max_chars)
        if split_pos < max_chars // 2:
            split_pos = max_chars
        parts.append(text[:split_pos].strip())
        text = text[split_pos:].strip()
    return parts


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def ingest_all(max_chunks: int | None = None) -> list[dict[str, Any]]:
    """Load all data sources and return a unified list of chunks."""
    if max_chunks is None:
        max_chunks = MAX_CHUNKS

    all_chunks: list[dict[str, Any]] = []

    # 1. BNS sections (all 358 substantive criminal law sections)
    if BNS_SECTIONS.exists():
        chunks = _load_section_json(BNS_SECTIONS)
        print(f"  [BNS sections]   {len(chunks)} chunks")
        all_chunks.extend(chunks)

    # 2. BSA sections (all 170 Indian evidence sections)
    if BSA_SECTIONS.exists():
        chunks = _load_section_json(BSA_SECTIONS)
        print(f"  [BSA sections]   {len(chunks)} chunks")
        all_chunks.extend(chunks)

    # 3. IPC PDF (all 120 pages extracted page-by-page)
    if IPC_PDF.exists():
        chunks = _extract_pdf_pages(IPC_PDF, "Indian Penal Code 1860")
        print(f"  [IPC PDF]        {len(chunks)} chunks")
        all_chunks.extend(chunks)

    # 4. BNSS sections (criminal procedure: arrest, bail, trials, investigation)
    if BNSS_SECTIONS.exists():
        chunks = _load_section_json(BNSS_SECTIONS)
        if max_chunks and len(all_chunks) + len(chunks) > max_chunks:
            # Leave room for BNS indepth while taking key procedural sections
            cap = max(50, max_chunks - len(all_chunks) - 50)
            chunks = chunks[:cap]
        print(f"  [BNSS sections]  {len(chunks)} chunks")
        all_chunks.extend(chunks)

    # 5. BNS indepth (offence-punishment table)
    if BNS_INDEPTH.exists():
        chunks = _load_bns_indepth(BNS_INDEPTH)
        if max_chunks and len(all_chunks) + len(chunks) > max_chunks:
            cap = max(10, max_chunks - len(all_chunks))
            chunks = chunks[:cap]
        print(f"  [BNS indepth]    {len(chunks)} chunks")
        all_chunks.extend(chunks)

    # 6. Law of Crimes PDF (scanned)
    if LAW_OF_CRIMES_PDF.exists():
        chunks = _extract_pdf_pages(LAW_OF_CRIMES_PDF, "Law of Crimes-I (IPC)")
        print(f"  [Law of Crimes]  {len(chunks)} chunks")
        all_chunks.extend(chunks)

    print(f"\n  Total chunks: {len(all_chunks)}")
    return all_chunks
