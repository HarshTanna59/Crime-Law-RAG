# Indian Law RAG — Intelligent Legal Question Answering & Document Retrieval

A Retrieval-Augmented Generation (RAG) system for Indian law that answers legal questions grounded in real statutory data from BNS 2023, BNSS 2023, BSA 2023, and the Indian Penal Code 1860.

## Architecture

```
Legal Data (JSON/JSONL/PDF)
  → Parsing & Cleaning
    → Metadata-Aware Chunking
      → Gemini Embeddings (text-embedding-004)
        → Persistent FAISS Index
          → Runtime Query Embedding
            → Top-K Retrieval
              → Gemini Grounded Answer (gemini-2.0-flash)
                → Citations & Source Cards
                  → FastAPI Backend → Next.js Frontend
```

## Data Sources

| Source | File | Records |
|--------|------|---------|
| BNS 2023 (Sections) | `bns_sections.json` | 358 |
| BNSS 2023 (Sections) | `bnss_sections.json` | 531 |
| BSA 2023 (Sections) | `bsa_sections.json` | 170 |
| BNS Offence Table | `BNS_indepth.jsonl` | 459 |
| Indian Penal Code 1860 | `1742378582_Indian_Penal_Code_1860.pdf` | 120 pages |
| **Total Chunks** | | **1,638** |

## Setup

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
```

### 3. Build the FAISS Index

```bash
python scripts/build_index.py
```

This ingests all data, generates Gemini embeddings, and saves the persistent FAISS index to `indexes/`.

### 4. Start the Backend

```bash
uvicorn backend.main:app --reload --port 8000
```

### 5. Start the Frontend

```bash
cd frontend
npm run dev
```

Open http://localhost:3000

## API

### `GET /health`
Returns system status and index statistics.

### `POST /ask`
```json
{
  "question": "What is the punishment for murder under BNS 2023?",
  "top_k": 5
}
```

Returns:
```json
{
  "answer": "...",
  "sources": [
    {
      "source_label": "Section 103, BNS 2023",
      "source_type": "dataset",
      "act": "BNS 2023",
      "chapter": "CHAPTER VI",
      "section_number": "103",
      "section_title": "Punishment for murder",
      "similarity_score": 0.89,
      "text_preview": "..."
    }
  ],
  "question": "..."
}
```

## Evaluation

```bash
python scripts/evaluate.py
```

Runs 8 test questions derived from the real indexed data and reports pass/fail with keyword matching and source relevance checks.

## Project Structure

```
├── backend/
│   ├── config.py        # Configuration & paths
│   ├── ingestion.py     # JSON/JSONL/PDF parsing
│   ├── embeddings.py    # Gemini embedding generation
│   ├── retrieval.py     # FAISS index management
│   ├── rag.py           # RAG pipeline
│   └── main.py          # FastAPI server
├── scripts/
│   ├── ingest.py        # Data ingestion test
│   ├── build_index.py   # Build FAISS index
│   └── evaluate.py      # Evaluation suite
├── frontend/            # Next.js UI
├── data/                # Legal datasets
├── indexes/             # Persistent FAISS index
├── .env.example         # Environment template
├── requirements.txt     # Python deps
└── README.md
```

## Tech Stack

- **Backend**: Python, FastAPI, PyMuPDF, FAISS, Gemini API
- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Embeddings**: Gemini text-embedding-004 (768-dim)
- **Generation**: Gemini 2.0 Flash
- **Index**: FAISS FlatIP (cosine similarity)
