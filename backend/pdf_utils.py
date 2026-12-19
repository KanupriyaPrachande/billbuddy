import base64
import binascii
import io
import logging
from dataclasses import dataclass

from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader

from backend.config import ALLOWED_MIME_TYPES, MAX_FILE_BYTES, MIN_PDF_TEXT_CHARS

logger = logging.getLogger(__name__)

IMAGE_MIME_TYPES = frozenset(
    {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}
)


@dataclass
class ValidatedUpload:
    data: bytes
    mime_type: str
    filename: str
    is_pdf: bool


def _normalize_mime_type(raw_mime: str | None) -> str:
    if not raw_mime:
        return ""
    mime = raw_mime.split(";")[0].strip().lower()
    if mime == "image/jpg":
        return "image/jpeg"
    return mime


def _sniff_mime_type(data: bytes) -> str | None:
    """Detect file type from magic bytes to prevent spoofed Content-Type headers."""
    if data.startswith(b"%PDF-"):
        return "application/pdf"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        brand = data[8:12].lower()
        if brand in {b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1"}:
            return "image/heic"
        if brand in {b"heif"}:
            return "image/heif"
    return None


async def read_and_validate_upload(
    upload: UploadFile,
    field_label: str,
) -> ValidatedUpload:
    declared_mime = _normalize_mime_type(upload.content_type)
    if declared_mime and declared_mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"{field_label}: unsupported file type. Please upload an image (JPEG, PNG, WebP, HEIC) or PDF.",
        )

    # Read at most MAX_FILE_BYTES + 1 to fail fast without loading huge payloads
    data = await upload.read(MAX_FILE_BYTES + 1)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{field_label}: the uploaded file is empty.",
        )
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"{field_label}: file exceeds the 4 MB limit.",
        )

    sniffed_mime = _sniff_mime_type(data)
    if not sniffed_mime or sniffed_mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"{field_label}: file content is not a supported image or PDF.",
        )

    safe_name = (upload.filename or field_label).strip()[:120]
    return ValidatedUpload(
        data=data,
        mime_type=sniffed_mime,
        filename=safe_name,
        is_pdf=(sniffed_mime == "application/pdf"),
    )


def extract_pdf_text(data: bytes) -> str | None:
    """Extract selectable text from a PDF using pypdf.

    Returns cleaned text if it has at least MIN_PDF_TEXT_CHARS non-whitespace
    characters; otherwise returns None so the caller can fall back to Gemini
    transcription. Never logs document contents.
    """
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            logger.info("Uploaded PDF is encrypted; cannot extract selectable text.")
            return None
        pages_text: list[str] = []
        for page in reader.pages:
            text = page.extract_text() or ""
            if text.strip():
                pages_text.append(text.strip())
        combined = "\n\n".join(pages_text).strip()
        non_ws_len = len("".join(combined.split()))
        if non_ws_len >= MIN_PDF_TEXT_CHARS:
            return combined
        return None
    except Exception as exc:
        logger.warning("PDF text extraction failed: %s", type(exc).__name__)
        return None


def decode_and_validate_image_data_url(
    data_url: str,
    field_label: str = "Fault photo",
) -> ValidatedUpload:
    """Decode a base64 image data URL and validate size (<= 4 MB) and magic bytes."""
    raw = (data_url or "").strip()
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{field_label}: empty image data.",
        )

    declared_mime = ""
    b64_part = raw
    if raw.startswith("data:"):
        if ";base64," not in raw:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_label}: invalid image encoding.",
            )
        header, b64_part = raw.split(";base64,", 1)
        declared_mime = _normalize_mime_type(header[len("data:") :])
        if declared_mime and declared_mime not in IMAGE_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"{field_label}: unsupported image type. Please upload JPEG, PNG, WebP, or HEIC.",
            )

    # Guard against oversized base64 payloads before decoding
    max_b64_len = ((MAX_FILE_BYTES + 2) // 3) * 4 + 16
    if len(b64_part) > max_b64_len:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"{field_label}: image exceeds the 4 MB limit.",
        )

    try:
        data = base64.b64decode(b64_part, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{field_label}: invalid image data.",
        )

    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{field_label}: the uploaded image is empty.",
        )
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"{field_label}: image exceeds the 4 MB limit.",
        )

    sniffed_mime = _sniff_mime_type(data)
    if not sniffed_mime or sniffed_mime not in IMAGE_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"{field_label}: file content is not a supported image.",
        )

    return ValidatedUpload(
        data=data,
        mime_type=sniffed_mime,
        filename="fault-photo",
        is_pdf=False,
    )
