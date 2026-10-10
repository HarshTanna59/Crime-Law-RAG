"""Document and image upload processing: text extraction, OCR, and validation.

Supports PDF, DOCX, TXT, JPG, JPEG, and PNG files.
Extracts text without persisting files unnecessarily to disk.
"""

import io
import re
from typing import Any
from pathlib import Path
from PIL import Image
import pymupdf
import google.generativeai as genai

from backend.config import GEMINI_API_KEY, GENERATION_MODEL

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".jpg", ".jpeg", ".png"}


class DocumentProcessingError(Exception):
    """Custom exception for document processing errors."""
    pass


def validate_file(filename: str, file_bytes: bytes) -> str:
    """Validate file extension and size. Returns lowercased extension."""
    if not filename:
        raise DocumentProcessingError("Filename must not be empty.")

    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise DocumentProcessingError(
            f"Unsupported file format '{ext}'. Supported formats: PDF, DOCX, TXT, JPG, JPEG, PNG."
        )

    if len(file_bytes) == 0:
        raise DocumentProcessingError("Uploaded file is empty (0 bytes).")

    if len(file_bytes) > MAX_FILE_SIZE_BYTES:
        raise DocumentProcessingError(
            f"File size exceeds the 15 MB limit ({len(file_bytes) / (1024 * 1024):.2f} MB)."
        )

    return ext


def extract_from_txt(file_bytes: bytes) -> str:
    """Extract text from TXT bytes using multiple encoding fallbacks."""
    for enc in ["utf-8", "utf-8-sig", "latin-1", "cp1252"]:
        try:
            text = file_bytes.decode(enc).strip()
            if text:
                return text
        except UnicodeDecodeError:
            continue

    raise DocumentProcessingError("Could not decode text file with standard encodings.")


def extract_from_docx(file_bytes: bytes) -> str:
    """Extract paragraphs and tables from a DOCX file in-memory."""
    try:
        import docx
    except ImportError:
        raise DocumentProcessingError("python-docx is required for DOCX extraction.")

    try:
        doc = docx.Document(io.BytesIO(file_bytes))
        lines = []

        # Extract paragraphs
        for p in doc.paragraphs:
            text = p.text.strip()
            if text:
                lines.append(text)

        # Extract tables
        for table in doc.tables:
            for row in table.rows:
                row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_cells:
                    lines.append(" | ".join(row_cells))

        full_text = "\n\n".join(lines).strip()
        if not full_text:
            raise DocumentProcessingError("Word document contains no extractable text.")
        return full_text
    except Exception as e:
        if isinstance(e, DocumentProcessingError):
            raise
        raise DocumentProcessingError(f"Corrupted or invalid DOCX document: {str(e)}")


def extract_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    """Extract text from PDF pages. Returns (extracted_text, page_count).
    
    If digital text is absent (scanned PDF), falls back to OCR.
    """
    try:
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception as e:
        raise DocumentProcessingError(f"Corrupted or unreadable PDF: {str(e)}")

    page_count = len(doc)
    if page_count == 0:
        doc.close()
        raise DocumentProcessingError("PDF document has 0 pages.")

    pages_text = []
    scanned_pages = []

    for i in range(page_count):
        page = doc[i]
        text = page.get_text().strip()
        if text and len(text) > 30:
            pages_text.append(f"--- Page {i + 1} ---\n{text}")
        else:
            scanned_pages.append(i)

    # If all or most pages lack text, run OCR on the first few pages
    if len(pages_text) == 0 and scanned_pages:
        ocr_texts = []
        max_ocr_pages = min(page_count, 5)  # OCR first 5 pages to respect quota & latency
        for p_idx in range(max_ocr_pages):
            page = doc[p_idx]
            pix = page.get_pixmap(dpi=150)
            img_bytes = pix.tobytes("png")
            try:
                page_ocr = ocr_image_bytes(img_bytes, mime_type="image/png")
                if page_ocr:
                    ocr_texts.append(f"--- Page {p_idx + 1} (OCR) ---\n{page_ocr}")
            except Exception:
                pass

        doc.close()
        if ocr_texts:
            return "\n\n".join(ocr_texts), page_count
        raise DocumentProcessingError(
            "PDF appears to be scanned or contains image-only pages that could not be OCR-transcribed."
        )

    doc.close()
    return "\n\n".join(pages_text), page_count


def ocr_image_bytes(file_bytes: bytes, mime_type: str = "image/jpeg") -> str:
    """Perform OCR on image bytes using Gemini Vision."""
    try:
        # Verify valid image with PIL
        image = Image.open(io.BytesIO(file_bytes))
        image.verify()
    except Exception as e:
        raise DocumentProcessingError(f"Invalid or corrupted image file: {str(e)}")

    if not GEMINI_API_KEY:
        raise DocumentProcessingError("Gemini API key is required for image OCR transcription.")

    prompt = (
        "Extract and transcribe all text, legal statements, names, dates, FIR numbers, "
        "complaint details, and statutory references from this document image verbatim. "
        "Preserve original wording and structure as faithfully as possible."
    )

    models_to_try = [
        GENERATION_MODEL,
        "models/gemini-3.5-flash-lite",
        "models/gemini-flash-lite-latest",
        "models/gemini-3.1-flash-lite",
        "models/gemini-3.5-flash",
    ]

    for model_name in models_to_try:
        try:
            model = genai.GenerativeModel(model_name)
            response = model.generate_content([
                prompt,
                {"mime_type": mime_type, "data": file_bytes}
            ])
            text = response.text.strip()
            if text:
                return text
        except Exception:
            continue

    raise DocumentProcessingError("OCR transcription could not extract legible text from this image.")


def process_uploaded_file(filename: str, file_bytes: bytes) -> dict[str, Any]:
    """End-to-end file processing: validation, extraction/OCR, and metadata creation."""
    ext = validate_file(filename, file_bytes)
    page_count = 1
    extracted_text = ""

    if ext == ".txt":
        extracted_text = extract_from_txt(file_bytes)
    elif ext == ".docx":
        extracted_text = extract_from_docx(file_bytes)
    elif ext == ".pdf":
        extracted_text, page_count = extract_from_pdf(file_bytes)
    elif ext in {".jpg", ".jpeg", ".png"}:
        mime = "image/png" if ext == ".png" else "image/jpeg"
        extracted_text = ocr_image_bytes(file_bytes, mime_type=mime)

    cleaned_text = re.sub(r'\n{3,}', '\n\n', extracted_text).strip()
    if not cleaned_text:
        raise DocumentProcessingError("No legible or extractable text was found in the uploaded document.")

    # Generate a brief factual excerpt for UI preview
    preview = cleaned_text[:300] + ("…" if len(cleaned_text) > 300 else "")

    return {
        "filename": filename,
        "file_type": ext.lstrip(".").upper(),
        "file_size": len(file_bytes),
        "page_count": page_count,
        "extracted_text": cleaned_text,
        "preview": preview,
        "char_count": len(cleaned_text),
    }
