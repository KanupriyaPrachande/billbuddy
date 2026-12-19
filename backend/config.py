import os
from zoneinfo import ZoneInfo

# Single source of truth for Gemini model names
MODEL_PRIMARY = "gemini-4-hydrogen"
MODEL_FALLBACK = "gemini-3.8-flash"
GEMINI_MODELS = (MODEL_PRIMARY, MODEL_FALLBACK)

# File upload constraints
MAX_FILE_BYTES = 4 * 1024 * 1024  # 4 MB per file
ALLOWED_MIME_TYPES = frozenset(
    {
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/heic",
        "image/heif",
        "application/pdf",
    }
)

# Minimum non-whitespace character count to treat a PDF as having selectable text
MIN_PDF_TEXT_CHARS = 30

# Timezone for all date/expiry calculations
INDIA_TZ = ZoneInfo("Asia/Kolkata")


def get_gemini_api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def get_firebase_project_id() -> str:
    return (
        os.environ.get("FIREBASE_PROJECT_ID")
        or os.environ.get("GOOGLE_CLOUD_PROJECT")
        or ""
    ).strip()


def get_static_dir() -> str:
    return os.environ.get(
        "STATIC_DIR",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "static"),
    )
