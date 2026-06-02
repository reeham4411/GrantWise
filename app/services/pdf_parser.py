"""
GrantWise — PDF Parser Service (PyMuPDF)
Handles: upload validation, text extraction, empty-doc detection
"""
from __future__ import annotations
import io
import logging
from typing import Tuple

import fitz  # PyMuPDF

from app.utils.errors import bad_request, unprocessable

logger = logging.getLogger("grantwise.pdf")

# Maximum allowed PDF size: 50 MB
MAX_PDF_BYTES = 50 * 1024 * 1024


def validate_pdf_bytes(data: bytes, filename: str) -> None:
    """Raise HTTPException if the uploaded bytes are not a valid PDF."""
    if len(data) == 0:
        raise bad_request("Uploaded file is empty.")

    if len(data) > MAX_PDF_BYTES:
        raise bad_request(
            f"File exceeds the 50 MB size limit ({len(data) // (1024*1024)} MB uploaded)."
        )

    # PDF magic bytes: %PDF-
    if not data[:5].startswith(b"%PDF-"):
        raise bad_request(
            f"File '{filename}' does not appear to be a valid PDF (missing PDF header)."
        )


def extract_text_from_bytes(data: bytes) -> Tuple[str, int]:
    """
    Extract all text from a PDF given its raw bytes.
    Returns (full_text, page_count).
    Raises HTTPException on unreadable documents.
    """
    try:
        doc = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        logger.error(f"PyMuPDF failed to open document: {exc}")
        raise unprocessable(f"Could not open PDF file. It may be corrupted or password-protected.")

    page_count = len(doc)
    if page_count == 0:
        raise bad_request("PDF contains zero pages.")

    pages_text: list[str] = []
    for page_num, page in enumerate(doc, start=1):
        try:
            text = page.get_text("text")  # plain text extraction
            pages_text.append(text)
        except Exception as exc:
            logger.warning(f"Could not extract text from page {page_num}: {exc}")
            pages_text.append("")  # keep page slot, continue

    doc.close()

    full_text = "\n\n".join(pages_text).strip()

    if not full_text:
        raise unprocessable(
            "PDF appears to contain no extractable text. "
            "It may be a scanned image PDF. OCR support is not yet enabled."
        )

    logger.info(f"Extracted {len(full_text)} chars from {page_count} pages.")
    return full_text, page_count


def get_pdf_preview(text: str, chars: int = 500) -> str:
    """Return the first `chars` characters for quick inspection."""
    return text[:chars].replace("\n", " ").strip()
