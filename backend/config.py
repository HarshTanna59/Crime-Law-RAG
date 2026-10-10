"""Configuration for the Indian Law RAG system."""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
INDEX_DIR = PROJECT_ROOT / "indexes"

# Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
EMBEDDING_MODEL = "models/gemini-embedding-2"
GENERATION_MODEL = "models/gemini-3.5-flash-lite"
EMBEDDING_DIMENSION = 3072

DEFAULT_TOP_K = 5
CHUNK_MAX_TOKENS = 1500  # approximate token limit per chunk
MAX_CHUNKS = int(os.getenv("MAX_CHUNKS", "800"))  # Quota safety guard for free-tier Gemini API (1000 requests/day limit)

# Data files
BNS_SECTIONS = DATA_DIR / "bns_sections.json"
BNSS_SECTIONS = DATA_DIR / "bnss_sections.json"
BSA_SECTIONS = DATA_DIR / "bsa_sections.json"
BNS_INDEPTH = DATA_DIR / "BNS_indepth.jsonl"
IPC_PDF = DATA_DIR / "1742378582_Indian_Penal_Code_1860.pdf"
LAW_OF_CRIMES_PDF = DATA_DIR / "33_Law_of_Crimes-I(Indian_Penal_Code).pdf"

# Index
FAISS_INDEX_PATH = INDEX_DIR / "legal_index.faiss"
METADATA_PATH = INDEX_DIR / "legal_metadata.json"
