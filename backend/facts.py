import re
from datetime import date, datetime, timedelta
from typing import Optional

from dateutil.relativedelta import relativedelta

from backend.config import INDIA_TZ
from backend.schemas import (
    ExtractionResponse,
    GeminiExtractionOutput,
    ReturnStatus,
    WarrantyClause,
    WarrantyStatus,
    WarrantyTextSource,
)

CORE_FIELDS = (
    "productName",
    "brand",
    "modelNumber",
    "serialNumber",
    "serialFromPhoto",
    "sellerName",
    "invoiceNumber",
    "purchaseDate",
    "warrantyMonths",
    "returnDays",
)

_ALLOWED_UNCERTAIN_SET = frozenset(CORE_FIELDS) | {"clauses", "warrantyText"}
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_SERIAL_CLEAN_RE = re.compile(r"[^A-Z0-9]")


def _clean_str(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned or cleaned.lower() in {"null", "none", "n/a", "unknown"}:
        return None
    return cleaned


def _validate_iso_date(value: Optional[str], today_ist: date) -> tuple[Optional[date], bool]:
    """Validate YYYY-MM-DD strictly. Returns (parsed_date_or_none, is_uncertain)."""
    cleaned = _clean_str(value)
    if not cleaned:
        return None, True
    if not _DATE_RE.match(cleaned):
        return None, True
    try:
        parsed = date.fromisoformat(cleaned)
    except ValueError:
        return None, True
    # Reject obviously bogus years
    if parsed.year < 1990 or parsed.year > today_ist.year + 1:
        return None, True
    # Flag future dates (allow +1 day for clock skew across timezones)
    is_future = parsed > (today_ist + timedelta(days=1))
    return parsed, is_future


def _validate_non_negative_int(value: Optional[int], max_value: int) -> Optional[int]:
    if value is None or isinstance(value, bool):
        return None
    try:
        iv = int(value)
    except (TypeError, ValueError):
        return None
    if iv < 0 or iv > max_value:
        return None
    return iv


def normalize_for_quote_match(text: str) -> str:
    """Normalize text for verbatim quote checks (ignore case, line breaks, extra spaces)."""
    normalized = (
        text.replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2013", "-")
        .replace("\u2014", "-")
    )
    return " ".join(normalized.lower().split())


def verify_clauses_against_text(
    clauses: list[WarrantyClause],
    warranty_text: Optional[str],
) -> tuple[list[WarrantyClause], int]:
    """Check each clause quote against warranty_text.

    When warranty_text is present, only quotes that appear in it (ignoring case,
    line breaks, and extra spaces) are kept. Returns (kept_clauses, removed_count).
    """
    cleaned_clauses: list[WarrantyClause] = []
    for c in clauses:
        quote = (c.quote or "").strip()
        if not quote:
            continue
        section = _clean_str(c.section)
        cleaned_clauses.append(
            WarrantyClause(type=c.type, quote=quote, section=section)
        )

    if not warranty_text or not warranty_text.strip():
        return cleaned_clauses, 0

    haystack = normalize_for_quote_match(warranty_text)
    kept: list[WarrantyClause] = []
    removed = 0
    for c in cleaned_clauses:
        needle = normalize_for_quote_match(c.quote)
        if needle and needle in haystack:
            kept.append(c)
        else:
            removed += 1
    return kept, removed


def normalize_serial(serial: str) -> str:
    return _SERIAL_CLEAN_RE.sub("", serial.upper())


def calculate_warranty_dates(
    purchase_date: Optional[date],
    warranty_months: Optional[int],
    return_days: Optional[int],
    today_ist: date,
) -> tuple[
    Optional[str],
    Optional[str],
    Optional[int],
    Optional[int],
    WarrantyStatus,
    ReturnStatus,
]:
    """Pure-code date calculations in India time (Asia/Kolkata).

    Uses dateutil.relativedelta for month additions so month ends are handled
    accurately (e.g., 31 Jan + 1 month = 28 or 29 Feb).
    """
    warranty_expiry_date: Optional[date] = None
    warranty_days_left: Optional[int] = None
    warranty_status: WarrantyStatus = "unknown"

    if purchase_date is not None and warranty_months is not None:
        warranty_expiry_date = purchase_date + relativedelta(months=warranty_months)
        warranty_days_left = (warranty_expiry_date - today_ist).days
        warranty_status = "active" if warranty_days_left >= 0 else "expired"

    return_by_date: Optional[date] = None
    return_days_left: Optional[int] = None
    return_status: ReturnStatus = "unknown"

    if purchase_date is not None and return_days is not None:
        return_by_date = purchase_date + timedelta(days=return_days)
        return_days_left = (return_by_date - today_ist).days
        return_status = "eligible" if return_days_left >= 0 else "expired"

    return (
        warranty_expiry_date.isoformat() if warranty_expiry_date else None,
        return_by_date.isoformat() if return_by_date else None,
        warranty_days_left,
        return_days_left,
        warranty_status,
        return_status,
    )


def build_extraction_response(
    raw: GeminiExtractionOutput,
    *,
    warranty_text: Optional[str],
    warranty_text_source: WarrantyTextSource,
    model_used: str,
    today_ist: Optional[date] = None,
) -> ExtractionResponse:
    if today_ist is None:
        today_ist = datetime.now(INDIA_TZ).date()

    product_name = _clean_str(raw.productName)
    brand = _clean_str(raw.brand)
    model_number = _clean_str(raw.modelNumber)
    serial_number = _clean_str(raw.serialNumber)
    serial_from_photo = _clean_str(raw.serialFromPhoto)
    seller_name = _clean_str(raw.sellerName)
    invoice_number = _clean_str(raw.invoiceNumber)

    purchase_date_obj, purchase_date_uncertain = _validate_iso_date(
        raw.purchaseDate, today_ist
    )
    purchase_date_str = purchase_date_obj.isoformat() if purchase_date_obj else None

    warranty_months = _validate_non_negative_int(raw.warrantyMonths, max_value=240)
    return_days = _validate_non_negative_int(raw.returnDays, max_value=365)

    # Check quotes against warrantyText when available
    verified_clauses, removed_count = verify_clauses_against_text(
        raw.clauses, warranty_text
    )

    # Serial mismatch check
    serial_mismatch = False
    if serial_number and serial_from_photo:
        if normalize_serial(serial_number) != normalize_serial(serial_from_photo):
            serial_mismatch = True

    # Build deduplicated uncertainFields list
    uncertain: list[str] = []

    def _flag(field_name: str) -> None:
        if field_name not in uncertain:
            uncertain.append(field_name)

    for fname in raw.uncertainFields:
        cleaned_fname = (fname or "").strip()
        if cleaned_fname in _ALLOWED_UNCERTAIN_SET:
            _flag(cleaned_fname)

    field_values = {
        "productName": product_name,
        "brand": brand,
        "modelNumber": model_number,
        "serialNumber": serial_number,
        "serialFromPhoto": serial_from_photo,
        "sellerName": seller_name,
        "invoiceNumber": invoice_number,
        "purchaseDate": purchase_date_str,
        "warrantyMonths": warranty_months,
        "returnDays": return_days,
    }
    for fname, fval in field_values.items():
        if fval is None:
            _flag(fname)

    if purchase_date_uncertain:
        _flag("purchaseDate")

    if serial_mismatch:
        _flag("serialNumber")
        _flag("serialFromPhoto")

    if removed_count > 0:
        _flag("clauses")

    # Deterministic date calculations in Asia/Kolkata
    (
        warranty_expiry,
        return_by,
        warranty_days_left,
        return_days_left,
        warranty_status,
        return_status,
    ) = calculate_warranty_dates(
        purchase_date_obj, warranty_months, return_days, today_ist
    )

    return ExtractionResponse(
        productName=product_name,
        brand=brand,
        modelNumber=model_number,
        serialNumber=serial_number,
        serialFromPhoto=serial_from_photo,
        sellerName=seller_name,
        invoiceNumber=invoice_number,
        purchaseDate=purchase_date_str,
        warrantyMonths=warranty_months,
        returnDays=return_days,
        clauses=verified_clauses,
        uncertainFields=uncertain,
        warrantyText=warranty_text,
        warrantyTextSource=warranty_text_source,
        warrantyExpiry=warranty_expiry,
        returnBy=return_by,
        warrantyDaysLeft=warranty_days_left,
        returnDaysLeft=return_days_left,
        warrantyStatus=warranty_status,
        returnStatus=return_status,
        todayIst=today_ist.isoformat(),
        serialMismatch=serial_mismatch,
        unverifiedQuotesRemoved=removed_count,
        modelUsed=model_used,
    )
