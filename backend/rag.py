"""RAG pipeline: retrieve → prompt → generate grounded answer."""

from typing import Any

import google.generativeai as genai

from backend.config import GEMINI_API_KEY, GENERATION_MODEL
from backend.embeddings import embed_query
from backend.retrieval import search

genai.configure(api_key=GEMINI_API_KEY)

import re

SYSTEM_PROMPT = """You are an authoritative, expert Indian Law Legal Assistant specializing in Bharatiya Nyaya Sanhita (BNS 2023), Bharatiya Nagarik Suraksha Sanhita (BNSS 2023), Bharatiya Sakshya Adhiniyam (BSA 2023), and the Indian Penal Code (IPC 1860).

Your goal is to provide complete, well-structured, precise, and completely source-grounded answers.

STRICT GROUNDING & ACCURACY RULES:
1. STRICT SOURCE FIDELITY:
   - Base all statutory provisions, offences, elements, punishments, bailability, and exceptions EXCLUSIVELY on the retrieved legal sources and established conversation context.
   - Never invent or assume sections, penalties, or statutory facts.
   - For every major claim, cite the relevant section and Act explicitly (e.g., [BNS 2023, Section 103], [IPC 1860, Section 302], or [Source Label]).

2. COMPREHENSIVE ANSWER STRUCTURE:
   When supported by the retrieved sources, organize your answer logically with clean Markdown:
   - **Statutory Provision & Title**: Specify Act name, section number, and title.
   - **Essential Elements / Offence Definition**: Explain the legal ingredients required to constitute the offence or condition.
   - **Punishment & Penalties**: Explicitly list all punishments (imprisonment term, death penalty, fine, community service).
   - **Procedural Classification (if present in sources)**: Note Cognizable/Non-cognizable, Bailable/Non-bailable, and Triable court.
   - **Exceptions, Explanations & Provisos**: Detail statutory exceptions or defences if present in the retrieved provisions.
   - **IPC – BNS Comparison (when comparing or both are retrieved)**: Detail the old IPC section vs the new BNS section, comparing offence scope, penalties, or key modifications.

3. CONVERSATIONAL CONTINUITY & FOLLOW-UPS:
   - Maintain context from previous messages when answering follow-up queries (e.g., clarifying "its punishment", "exceptions to this", or comparing previous sections).

4. INSUFFICIENT EVIDENCE & LIMITATIONS:
   - If the retrieved sources do not contain sufficient evidence to answer the user's question, respond clearly:
     "Insufficient evidence in the retrieved sources to answer this reliably."
   - If the sources answer part of the question but lack details on other aspects, state clearly what is supported and what is not mentioned in the retrieved sources.

5. PRESERVE IMPORTANT DETAILS:
   - Provide complete, thorough answers without prematurely cutting off explanations.
"""


def contextualize_query(question: str, messages: list[dict[str, str]] | None) -> str:
    """Build a standalone retrieval query when a follow-up question relies on chat context."""
    if not messages:
        return question

    recent_user_msgs = [m.get("content", "") for m in messages if m.get("role") == "user"]
    if not recent_user_msgs:
        return question

    last_user_q = recent_user_msgs[-1].strip()
    
    # Extract any section numbers mentioned in recent turns
    prior_sections = []
    for m in messages[-4:]:
        secs = re.findall(r'(?:section|sec\.?|§)\s*(\d+[a-z]?)', m.get("content", ""), re.IGNORECASE)
        prior_sections.extend(secs)
        
    q_lower = question.lower()
    followup_triggers = [
        "it", "this", "that", "these", "punishment", "penalty", "exception", "exceptions",
        "bailable", "cognizable", "triable", "arrest", "fine", "ipc", "bns", "bnss", "bsa",
        "what about", "how about", "and", "why", "who", "where", "difference"
    ]
    is_followup = any(re.search(rf"\b{re.escape(w)}\b", q_lower) for w in followup_triggers) or len(question.split()) <= 6

    if is_followup and last_user_q:
        sec_prefix = f"Section {prior_sections[-1]} " if prior_sections else ""
        return f"{sec_prefix}{last_user_q} | {question}"

    return question



def build_context(sources: list[dict[str, Any]]) -> str:
    """Build the context string from retrieved sources."""
    parts = []
    for i, src in enumerate(sources, 1):
        label = src.get("source_label", "Unknown")
        text = src.get("text", "")
        score = src.get("similarity_score", 0)
        act = src.get("act", "")
        sec = src.get("section_number", "")
        header = f"--- Source {i} [{label}] (Act: {act}, Section: {sec}, Similarity: {score}) ---"
        parts.append(f"{header}\n{text}")
    return "\n\n".join(parts)


def build_prompt(question: str, context: str, messages: list[dict[str, str]] | None = None) -> str:
    """Build the generation prompt including conversation history."""
    history_lines = []
    if messages:
        # Include up to last 6 turns (3 pairs) for concise context
        for m in messages[-6:]:
            role = "User" if m.get("role") == "user" else "Assistant"
            content = m.get("content", "").strip()
            # If assistant answer is very long, summarize/truncate in history to save context window
            if role == "Assistant" and len(content) > 600:
                content = content[:600] + "..."
            history_lines.append(f"{role}: {content}")

    history_block = ""
    if history_lines:
        history_block = "CONVERSATION HISTORY:\n" + "\n".join(history_lines) + "\n\n"

    return f"""{history_block}RETRIEVED LEGAL SOURCES:
{context}

CURRENT QUESTION:
{question}

Provide a complete, well-structured, and grounded legal answer in clean Markdown using ONLY the retrieved sources and conversation context above."""


def ask(
    question: str,
    index,
    metadata: list[dict[str, Any]],
    top_k: int = 5,
    messages: list[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """Full RAG pipeline: embed question → retrieve → generate answer."""
    # 1. Contextualize query if part of an ongoing conversation
    retrieval_query = contextualize_query(question, messages)

    # 2. Embed the question / contextualized query
    query_embedding = embed_query(retrieval_query)

    # 3. Retrieve top-k sources using hybrid search
    sources = search(index, metadata, query_embedding, top_k=top_k, query_text=retrieval_query)

    if not sources:
        return {
            "answer": "Insufficient evidence in the retrieved sources to answer this reliably.",
            "sources": [],
            "question": question,
        }

    # 4. Build context and prompt
    context = build_context(sources)
    prompt = build_prompt(question, context, messages=messages)

    # 5. Generate answer with model fallback & 4096-token window
    candidate_models = [
        GENERATION_MODEL,
        "models/gemini-3.5-flash",
        "models/gemini-3.5-flash-lite",
        "models/gemini-3.6-flash",
        "models/gemini-3.7-flash",
        "models/gemini-3.1-flash-lite",
    ]
    seen = set()
    models_to_try = [m for m in candidate_models if not (m in seen or seen.add(m))]

    generation_config = {
        "max_output_tokens": 4096,
        "temperature": 0.1,
    }

    answer_text = ""
    for model_name in models_to_try:
        try:
            model = genai.GenerativeModel(
                model_name,
                system_instruction=SYSTEM_PROMPT,
            )
            response = model.generate_content(prompt, generation_config=generation_config)
            answer_text = response.text
            break
        except Exception as e:
            err_str = str(e).lower()
            if "429" in err_str or "quota" in err_str or "resource_exhausted" in err_str:
                continue
            raise

    if not answer_text:
        answer_text = "Insufficient evidence in the retrieved sources to answer this reliably."

    # 5. Build response
    source_cards = []
    for src in sources:
        card = {
            "source_label": src.get("source_label", ""),
            "source_type": src.get("source_type", ""),
            "source_file": src.get("source_file", ""),
            "act": src.get("act", ""),
            "chapter": src.get("chapter", ""),
            "section_number": src.get("section_number", ""),
            "section_title": src.get("section_title", ""),
            "subsection": src.get("subsection", ""),
            "parent_section": src.get("parent_section", ""),
            "original_text": src.get("original_text", src.get("text", "")),
            "similarity_score": src.get("similarity_score", 0),
            "text_preview": src.get("text", "")[:300],
            "metadata": {
                "source_type": src.get("source_type", ""),
                "source_file": src.get("source_file", ""),
                "source_label": src.get("source_label", ""),
                "act": src.get("act", ""),
                "chapter": src.get("chapter", ""),
                "section_number": src.get("section_number", ""),
                "section_title": src.get("section_title", ""),
                "subsection": src.get("subsection", ""),
                "parent_section": src.get("parent_section", ""),
                "chunk_id": src.get("chunk_id", ""),
            }
        }
        if "page_number" in src:
            card["page_number"] = src["page_number"]
            card["metadata"]["page_number"] = src["page_number"]
        source_cards.append(card)

    return {
        "answer": answer_text,
        "sources": source_cards,
        "question": question,
    }
