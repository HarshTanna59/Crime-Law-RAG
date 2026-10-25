# Indian Law RAG — Intelligent Legal Question Answering & Document Retrieval

A refined, high-precision Retrieval-Augmented Generation (RAG) assistant for Indian Law grounded in real statutory data from Bharatiya Nyaya Sanhita (BNS 2023), Bharatiya Nagarik Suraksha Sanhita (BNSS 2023), Bharatiya Sakshya Adhiniyam (BSA 2023), and the Indian Penal Code (IPC 1860).

Features document and image upload analysis (PDF, DOCX, TXT, JPG, PNG with multimodal OCR), multi-turn follow-up retention, mathematically bounded relevance scores, and an executive professional Black & Red Indian legal technology interface.

---

## Key Features

1. **Grounded Statutory Retrieval**:
   - Covers all substantive offences (BNS 2023), criminal procedure (BNSS 2023), law of evidence (BSA 2023), and IPC 1860.
   - Statute-targeted multi-section ranking ensures companion sections (e.g. BNS Section 101 definition and Section 103 punishment) are accurately retrieved.
   - Refuses to invent statutory provisions or citations for fictional offences.

2. **Document & Image Legal Analysis**:
   - Upload FIRs, legal complaints, contracts, notices, and document screenshots directly from the chat composer.
   - Native support for **PDF**, **DOCX**, **TXT**, and images (**JPG**, **JPEG**, **PNG**) with vision OCR.
   - Grounded legal analysis: extracts stated facts, identifies applicable statutory sections, considers incident date (pre- vs post-July 1, 2024 for IPC vs BNS applicability), highlights missing evidence, and strictly refrains from guilt declarations.

3. **Mathematically Sound Relevance Scoring**:
   - FAISS `IndexFlatIP` over L2-normalized vectors calculates true Cosine Similarity ($[-1.0, 1.0]$).
   - Displayed percentages are strictly bounded ($0\% - 100\%$) alongside transparent qualitative tiers (*High Relevance*, *Medium Relevance*, *Contextual Reference*), eliminating confusing >100% scores.

4. **Cinematic Legal-Tech UI**:
   - Sophisticated dark legal workspace with cinematic Lady Justice background artwork, neoclassical courthouse columns, and elegant atmospheric lighting:
     - **Deep Ink (`#171A26`)**: Primary background and dark surfaces.
     - **Poolside Cobalt (`#2454D6`)**: Primary action buttons ("New Legal Inquiry", Send button), active navigation, and section markers.
     - **Coral Blush (`#F28C83`)**: Subtle ambient highlights, decorative accents, and secondary icons.
     - **Warm Porcelain (`#F4EBDD`)**: Major headings, serif typography, and readable statutory text.
   - Cinematic Lady Justice background artwork blended behind readable dark translucent glass panels.
   - Expandable source cards displaying actual retrieved statutory text, Act, and section citations.

---

## Setup & Local Execution

### 1. Python Environment

Install dependencies:
```bash
pip install -r requirements.txt
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and insert your Gemini API key:
```bash
cp .env.example .env
# Set GEMINI_API_KEY=your_key_here
```

### 3. FAISS Index

The repository includes pre-built vector indexes in `indexes/`.
To inspect or rebuild the index from source datasets:
```bash
# Inspect chunks without re-indexing
python scripts/build_index.py --inspect

# Rebuild index
python scripts/build_index.py
```

### 4. Run the Application

**Terminal 1 — FastAPI Backend**:
```bash
uvicorn backend.main:app --reload --port 8000
```

**Terminal 2 — Next.js Frontend**:
```bash
cd frontend
npm run dev
```

Visit **http://localhost:3000** in your browser.

---

## Automated Verification & Tests

To execute the comprehensive 14-point test suite:
```bash
python scripts/test_comprehensive.py
```

To run the benchmark query evaluation:
```bash
python scripts/evaluate.py
```

---

## API Reference

### `GET /health`
Returns service status, loaded vector count, and metadata records.

### `POST /upload`
Multipart upload for `PDF`, `DOCX`, `TXT`, `JPG`, `PNG`.
Returns extracted text, page count, and preview snippet.

### `POST /ask`
Submit legal queries with optional conversation history and attached document context.
```json
{
  "question": "What is Section 103 of BNS 2023?",
  "top_k": 5,
  "messages": [
    {"role": "user", "content": "Tell me about murder under BNS."}
  ],
  "attached_document": {
    "filename": "complaint.pdf",
    "file_type": "PDF",
    "file_size": 1024,
    "extracted_text": "...",
    "page_count": 1
  }
}
```

---

## Project Structure

```
├── backend/
│   ├── config.py             # Model settings, paths, and quota guardrails
│   ├── document_processor.py # PDF/DOCX/TXT extraction & Gemini Vision OCR
│   ├── embeddings.py         # Gemini text embeddings generation
│   ├── ingestion.py          # Legal dataset & PDF chunk loaders
│   ├── main.py               # FastAPI server (/health, /upload, /ask)
│   ├── rag.py                # Grounded prompt engineering & legal QA
│   └── retrieval.py          # FAISS FlatIP search & statute reranking
├── data/                     # Statutory JSON files & reference PDFs
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   └── MarkdownRenderer.tsx  # Pastel legal Markdown component
│   │   ├── globals.css               # Light pastel theme variables
│   │   ├── layout.tsx                # App layout
│   │   └── page.tsx                  # Conversational chatbot with upload
│   ├── tailwind.config.ts            # Custom palette definition
│   └── package.json
├── indexes/                  # Persistent FAISS index & metadata
├── scripts/
│   ├── build_index.py        # Index builder with --inspect option
│   ├── evaluate.py           # Evaluation benchmark suite
│   └── test_comprehensive.py # Full 14-point automated test suite
├── .env.example
├── requirements.txt
└── README.md
```
