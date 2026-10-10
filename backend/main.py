"""FastAPI server for the Indian Law RAG system.

Supports legal QA, conversational multi-turn sessions, document & image uploads (PDF, DOCX, TXT, JPG, PNG),
and statute-grounded retrieval.
"""

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.retrieval import load_index
from backend.rag import ask
from backend.document_processor import process_uploaded_file, DocumentProcessingError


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
    version="2.0.0",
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


class AttachedDocument(BaseModel):
    filename: str = Field(..., description="Original filename")
    file_type: str = Field(..., description="File extension / format")
    file_size: int = Field(0, description="Size in bytes")
    extracted_text: str = Field(..., description="Extracted textual content")
    page_count: int = Field(1, description="Page count")
    preview: str | None = Field(default=None, description="Short preview")


class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, description="Legal question to answer")
    top_k: int = Field(5, ge=1, le=20, description="Number of sources to retrieve")
    messages: list[MessageItem] | None = Field(default=None, description="Prior conversation messages")
    conversation_id: str | None = Field(default=None, description="Optional conversation session ID")
    attached_document: AttachedDocument | None = Field(default=None, description="Optional document uploaded by user")


class SourceCard(BaseModel):
    source_label: str
    source_type: str
    source_file: str
    act: str
    chapter: str
    section_number: str
    section_title: str
    similarity_score: float
    similarity_percentage: int = 0
    relevance_tier: str = "Relevant"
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
    document_attached: bool = False


class UploadResponse(BaseModel):
    status: str
    filename: str
    file_type: str
    file_size: int
    page_count: int
    extracted_text: str
    preview: str
    char_count: int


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


@app.post("/upload", response_model=UploadResponse)
async def upload_endpoint(file: UploadFile = File(...)):
    """Upload and extract text/OCR from PDF, DOCX, TXT, or images (JPG, PNG)."""
    try:
        content = await file.read()
        res = process_uploaded_file(file.filename or "unknown", content)
        return {
            "status": "success",
            **res,
        }
    except DocumentProcessingError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error processing document: {str(e)}")


@app.post("/ask", response_model=AskResponse)
def ask_endpoint(req: AskRequest):
    if _index is None or _metadata is None:
        raise HTTPException(status_code=503, detail="Index not loaded yet.")

    msgs = [{"role": m.role, "content": m.content} for m in req.messages] if req.messages else None
    doc_data = req.attached_document.model_dump() if req.attached_document else None

    result = ask(
        question=req.question,
        index=_index,
        metadata=_metadata,
        top_k=req.top_k,
        messages=msgs,
        document_data=doc_data,
    )

    if req.conversation_id:
        result["conversation_id"] = req.conversation_id

    return result
