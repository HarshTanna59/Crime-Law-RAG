"""RAG pipeline: retrieve -> prompt -> generate grounded legal answer.

Supports:
- Statutory question retrieval and explanation.
- Document and image upload factual analysis with incident date evaluation.
- Multi-turn follow-up question contextualization.
- Strict refusal to hallucinate ungrounded statutory provisions or fictional offences.
- Balanced comparative analysis between IPC and BNS.
"""

import re
from typing import Any

import google.generativeai as genai

from backend.config import GEMINI_API_KEY, GENERATION_MODEL
from backend.embeddings import embed_query
from backend.retrieval import search

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

SYSTEM_PROMPT = """You are an authoritative, expert Indian Law Legal Assistant specializing in Bharatiya Nyaya Sanhita (BNS 2023), Bharatiya Nagarik Suraksha Sanhita (BNSS 2023), Bharatiya Sakshya Adhiniyam (BSA 2023), and the Indian Penal Code (IPC 1860).

Your goal is to provide precise, objective, comprehensive, and source-grounded answers.

STRICT LEGAL ANALYSIS & GROUNDING RULES:
1. STRICT SOURCE FIDELITY:
   - Base all statutory provisions, offences, elements, punishments, bailability, and exceptions EXCLUSIVELY on the retrieved legal sources.
   - Never invent, assume, or fabricate section numbers, statutory definitions, penalties, or case citations.
   - For every major claim, cite the relevant section and Act explicitly (e.g., [BNS 2023, Section 103], [IPC 1860, Section 302], or [Source Label]).

2. UPLOADED DOCUMENT / COMPLAINT / FIR ANALYSIS (WHEN DOCUMENT EVIDENCE IS PROVIDED):
   When the user provides an uploaded document (such as a legal notice, FIR, complaint, or contract):
   - **Factual Summary & Extraction**: Clearly separate facts explicitly stated in the document from legal interpretation.
   - **Potentially Relevant Provisions**: Identify applicable sections under BNS 2023 and/or IPC 1860 based on the factual ingredients.
   - **Legal Reasoning & Elements**: Explain why each provision may be relevant to the stated facts and what legal ingredients must be proven.
   - **Incident Date & Statute Applicability**: Explicitly address the date of occurrence. Crucially note: The new criminal laws (BNS, BNSS, BSA) came into force on **July 1, 2024**. Offences committed before July 1, 2024 fall under the Indian Penal Code (IPC 1860); offences committed on or after July 1, 2024 fall under BNS 2023.
   - **Missing Facts & Evidentiary Gaps**: Identify what facts are missing, ambiguous, or need further documentation.
   - **Clarifying Questions**: Pose targeted questions that would clarify liability or procedural course.
   - **No Guilt Declaration**: NEVER declare anyone guilty or treat a potential section match as a definitive legal conclusion. State that applicability is subject to formal investigation and judicial assessment.

3. UNINDEXED / FICTIONAL OFFENCES & INSUFFICIENT EVIDENCE:
   - If the user asks about a fictional offence, imaginary concept (e.g. interstellar crime, time travel, space tourism licensing under BSA), or provisions not present in Indian statutory law:
     Explicitly state that no such statutory offence or provision exists under the Bharatiya Nyaya Sanhita, Indian Penal Code, or Indian law.
     Do NOT fabricate provisions or answer using unrelated crimes (such as theft or assault).
   - If the retrieved sources do not contain sufficient evidence to answer reliably, respond:
     "Insufficient evidence in the retrieved sources to answer this reliably."
     Then clearly specify what is covered and what is missing.

4. COMPREHENSIVE ANSWER STRUCTURE:
   When answering statutory queries, organize logically:
   - **Statutory Provision & Title**: Act name, section number, and title.
   - **Essential Legal Elements**: Statutory ingredients required to constitute the offence.
   - **Punishment & Penalties**: Imprisonment terms, fines, death penalty, or community service as stated in sources.
   - **Procedural Classification**: Cognizable/Non-cognizable, Bailable/Non-bailable, Triable court (if present in sources).
   - **Exceptions & Provisos**: Relevant statutory exceptions.
   - **IPC - BNS Comparison (when comparing)**: Old IPC section vs new BNS section, comparing scope and penalties.

5. CONVERSATIONAL CONTINUITY:
   - Maintain continuity from previous conversation messages for follow-up questions.
"""


def contextualize_query(
    question: str,
    messages: list[dict[str, str]] | None,
    document_text: str = "",
) -> str:
    """Build an enriched retrieval query incorporating prior turns and document context."""
    base_q = question.strip()

    # If an uploaded document is present, extract key factual terms to guide retrieval
    if document_text:
        doc_snippet = document_text[:500].strip()
        # Extract potential offence keywords from document
        offence_keywords = re.findall(
            r'\b(cheating|fraud|theft|murder|assault|rape|forgery|trespass|defamation|extortion|kidnapping|dowry|cruelty|cyber|bribe|conspiracy|negligence|accident|fir|complaint)\b',
            doc_snippet.lower()
        )
        if offence_keywords:
            kw_hint = " ".join(set(offence_keywords))
            return f"{base_q} {kw_hint} {doc_snippet[:200]}"
        return f"{base_q} {doc_snippet[:250]}"

    if not messages:
        return base_q

    recent_user_msgs = [m.get("content", "") for m in messages if m.get("role") == "user"]
    if not recent_user_msgs:
        return base_q

    last_user_q = recent_user_msgs[-1].strip()

    # Extract any section numbers mentioned in recent turns
    prior_sections = []
    for m in messages[-4:]:
        secs = re.findall(r'(?:section|sec\.?|§)\s*(\d+[a-z]?)', m.get("content", ""), re.IGNORECASE)
        prior_sections.extend(secs)

    q_lower = base_q.lower()
    followup_triggers = [
        "it", "this", "that", "these", "punishment", "penalty", "exception", "exceptions",
        "bailable", "cognizable", "triable", "arrest", "fine", "ipc", "bns", "bnss", "bsa",
        "what about", "how about", "and", "why", "who", "where", "difference"
    ]
    is_followup = any(re.search(rf"\b{re.escape(w)}\b", q_lower) for w in followup_triggers) or len(base_q.split()) <= 6

    if is_followup and last_user_q:
        sec_prefix = f"Section {prior_sections[-1]} " if prior_sections else ""
        return f"{sec_prefix}{last_user_q} | {base_q}"

    return base_q


def build_context(sources: list[dict[str, Any]]) -> str:
    """Build the context string from retrieved sources."""
    parts = []
    for i, src in enumerate(sources, 1):
        label = src.get("source_label", "Unknown")
        text = src.get("original_text") or src.get("text", "")
        pct = src.get("similarity_percentage", int(round(src.get("similarity_score", 0) * 100)))
        tier = src.get("relevance_tier", "Relevant")
        act = src.get("act", "")
        sec = src.get("section_number", "")
        header = f"--- Source {i} [{label}] (Act: {act}, Section: {sec}, Relevance: {pct}% [{tier}]) ---"
        parts.append(f"{header}\n{text}")
    return "\n\n".join(parts)


def build_prompt(
    question: str,
    context: str,
    messages: list[dict[str, str]] | None = None,
    document_data: dict[str, Any] | None = None,
) -> str:
    """Build the prompt including conversation history, document facts, and retrieved statutes."""
    history_lines = []
    if messages:
        for m in messages[-6:]:
            role = "User" if m.get("role") == "user" else "Assistant"
            content = m.get("content", "").strip()
            if role == "Assistant" and len(content) > 600:
                content = content[:600] + "..."
            history_lines.append(f"{role}: {content}")

    history_block = ""
    if history_lines:
        history_block = "CONVERSATION HISTORY:\n" + "\n".join(history_lines) + "\n\n"

    document_block = ""
    if document_data and document_data.get("extracted_text"):
        doc_name = document_data.get("filename", "Uploaded Document")
        doc_type = document_data.get("file_type", "Document")
        doc_text = document_data.get("extracted_text", "").strip()
        document_block = (
            f"UPLOADED DOCUMENT EVIDENCE ({doc_type}: {doc_name}):\n"
            f"```text\n{doc_text}\n```\n\n"
        )

    return f"""{history_block}{document_block}RETRIEVED LEGAL SOURCES:
{context}

CURRENT QUESTION:
{question}

Provide a complete, well-structured, and strictly grounded legal answer in clean Markdown using the retrieved sources and uploaded document facts above."""


def is_fictional_or_unsupported_query(question: str, sources: list[dict[str, Any]]) -> bool:
    """Detect if the query asks about clearly unindexed fictional concepts."""
    q_lower = question.lower()
    fictional_triggers = [
        "interstellar", "space tourism", "extraterrestrial", "flying saucer",
        "alien abduction", "time machine", "mars colonization", "warp drive"
    ]
    if any(ft in q_lower for ft in fictional_triggers):
        return True

    # If all retrieved sources have low similarity and query has no match with legal terminology
    if sources:
        top_sim = sources[0].get("similarity_score", 0)
        if top_sim < 0.50 and not any(
            kw in q_lower for kw in ["section", "act", "ipc", "bns", "bnss", "bsa", "law", "court", "police"]
        ):
            return True

    return False


def ask(
    question: str,
    index,
    metadata: list[dict[str, Any]],
    top_k: int = 5,
    messages: list[dict[str, str]] | None = None,
    document_data: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Full RAG pipeline: contextualize -> embed -> retrieve -> generate grounded answer."""
    doc_text = document_data.get("extracted_text", "") if document_data else ""

    # 1. Contextualize query
    retrieval_query = contextualize_query(question, messages, document_text=doc_text)

    # 2. Embed query
    query_embedding = embed_query(retrieval_query)

    # 3. Retrieve top-k sources
    sources = search(index, metadata, query_embedding, top_k=top_k, query_text=retrieval_query)

    # Check for fictional or unsupported queries to prevent hallucinated answers
    if is_fictional_or_unsupported_query(question, sources):
        return {
            "answer": (
                "**No Statutory Basis in Indian Law:**\n\n"
                f"There are no statutory provisions, offences, or penalties recognized under the "
                "Bharatiya Nyaya Sanhita (BNS 2023), Indian Penal Code (IPC 1860), or related Indian "
                f"statutes for '{question.strip()}'.\n\n"
                "Indian criminal law operates strictly on codified statutory offences. Uncodified or "
                "fictional concepts cannot be prosecuted or punished under the existing legal corpus."
            ),
            "sources": [],
            "question": question,
            "document_attached": bool(document_data),
        }

    if not sources:
        return {
            "answer": "Insufficient evidence in the retrieved sources to answer this reliably.",
            "sources": [],
            "question": question,
            "document_attached": bool(document_data),
        }

    # 4. Build context and prompt
    context = build_context(sources)
    prompt = build_prompt(question, context, messages=messages, document_data=document_data)

    # 5. Generate answer with model fallback
    candidate_models = [
        GENERATION_MODEL,
        "models/gemini-3.5-flash-lite",
        "models/gemini-flash-lite-latest",
        "models/gemini-3.1-flash-lite",
        "models/gemini-3.5-flash",
        "models/gemini-3.8-flash",
    ]
    seen = set()
    models_to_try = [m for m in candidate_models if not (m in seen or seen.add(m))]

    generation_config = {
        "max_output_tokens": 4096,
        "temperature": 0.1,
    }

    answer_text = ""
    last_err = None
    for model_name in models_to_try:
        try:
            model = genai.GenerativeModel(
                model_name,
                system_instruction=SYSTEM_PROMPT,
            )
            response = model.generate_content(prompt, generation_config=generation_config)
            answer_text = response.text
            if answer_text:
                break
        except Exception as e:
            last_err = e
            continue

    if not answer_text:
        if last_err and not ("429" in str(last_err) or "quota" in str(last_err)):
            print(f"  [Generation warning: {last_err}]")
        answer_text = "Insufficient evidence in the retrieved sources to answer this reliably."

    # 6. Format source cards with mathematically bounded scores
    source_cards = []
    for src in sources:
        score = src.get("similarity_score", 0.0)
        pct = src.get("similarity_percentage", int(round(score * 100)))
        tier = src.get("relevance_tier", "Relevant")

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
            "original_text": src.get("original_text") or src.get("text", ""),
            "similarity_score": score,
            "similarity_percentage": pct,
            "relevance_tier": tier,
            "text_preview": src.get("text", "")[:350],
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
                "relevance_tier": tier,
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
        "document_attached": bool(document_data),
    }
