"""FastAPI server for the Indian Law RAG system."""

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.retrieval import load_index
from backend.rag import ask


# ---------------------------------------------------------------------------
# Globals loaded at startup
# ---------------------------------------------------------------------------
_index = None
_metadata = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _index, _metadata
    print("Loading FAISS index …")
    _index, _metadata = load_index()
    print(f"  Loaded {_index.ntotal} vectors, {len(_metadata)} metadata records.")
    yield
    print("Shutting down.")


app = FastAPI(
    title="Indian Law RAG API",
    description="Intelligent Legal Question Answering & Document Retrieval",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class MessageItem(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text")


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, description="Legal question to answer")
    top_k: int = Field(5, ge=1, le=20, description="Number of sources to retrieve")
    messages: list[MessageItem] | None = Field(default=None, description="Prior conversation messages")
    conversation_id: str | None = Field(default=None, description="Optional conversation session ID")


class SourceCard(BaseModel):
    source_label: str
    source_type: str
    source_file: str
    act: str
    chapter: str
    section_number: str
    section_title: str
    similarity_score: float
    text_preview: str
    page_number: int | None = None
    subsection: str = ""
    parent_section: str = ""
    original_text: str = ""
    metadata: dict[str, Any] = Field(default_factory=dict)


class AskResponse(BaseModel):
    answer: str
    sources: list[SourceCard]
    question: str
    conversation_id: str | None = None


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "index_vectors": _index.ntotal if _index else 0,
        "metadata_records": len(_metadata) if _metadata else 0,
    }


@app.post("/ask", response_model=AskResponse)
def ask_endpoint(req: AskRequest):
    if _index is None or _metadata is None:
        raise HTTPException(status_code=503, detail="Index not loaded yet.")
    
    msgs = [{"role": m.role, "content": m.content} for m in req.messages] if req.messages else None
    result = ask(req.question, _index, _metadata, top_k=req.top_k, messages=msgs)
    if req.conversation_id:
        result["conversation_id"] = req.conversation_id
    return result

