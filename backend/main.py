import logging
import os
from typing import Optional

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.auth import verify_firebase_token
from backend.config import get_static_dir
from backend.facts import (
    build_assessment_response,
    build_extraction_response,
    recalculate_warranty_status,
)
from backend.gemini_service import assess_fault_with_gemini, extract_with_gemini
from backend.pdf_utils import (
    decode_and_validate_image_data_url,
    extract_pdf_text,
    read_and_validate_upload,
)
from backend.schemas import (
    AssessRequest,
    AssessResponse,
    ExtractionResponse,
    WarrantyTextSource,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="BillBuddy AI: Scan to Claim", version="1.0.0")


@app.get("/api/health")
def health_check() -> dict[str, str]:
    """Unauthenticated health check for Cloud Run."""
    return {"status": "ok", "service": "billbuddy-ai"}


@app.post("/api/extract", response_model=ExtractionResponse)
async def extract_document(
    bill: UploadFile = File(..., description="Bill or invoice image/PDF (required, max 4 MB)"),
    warranty: Optional[UploadFile] = File(default=None, description="Warranty document image/PDF (optional, max 4 MB)"),
    serialPhoto: Optional[UploadFile] = File(default=None, description="Serial number photo/PDF (optional, max 4 MB)"),
    user: dict = Depends(verify_firebase_token),
) -> ExtractionResponse:
    """Verify Firebase token, validate files, run Gemini extraction, and calculate dates in IST."""
    # Validate uploads (size + MIME + magic bytes)
    validated_bill = await read_and_validate_upload(bill, "Bill")

    validated_warranty = None
    if warranty is not None and (warranty.filename or "").strip():
        validated_warranty = await read_and_validate_upload(warranty, "Warranty document")

    validated_serial = None
    if serialPhoto is not None and (serialPhoto.filename or "").strip():
        validated_serial = await read_and_validate_upload(serialPhoto, "Serial number photo")

    # Determine warrantyText extraction strategy
    warranty_pdf_text: Optional[str] = None
    warranty_text_source: WarrantyTextSource = "none"
    should_transcribe_warranty = False

    if validated_warranty is not None:
        if validated_warranty.is_pdf:
            extracted_text = extract_pdf_text(validated_warranty.data)
            if extracted_text:
                warranty_pdf_text = extracted_text
                warranty_text_source = "pdf_text"
            else:
                should_transcribe_warranty = True
                warranty_text_source = "transcribed"
        else:
            should_transcribe_warranty = True
            warranty_text_source = "transcribed"

    # Call Gemini with model fallback off the event loop
    raw_output, model_used = await run_in_threadpool(
        extract_with_gemini,
        bill=validated_bill,
        warranty_upload=validated_warranty,
        warranty_pdf_text=warranty_pdf_text,
        serial_photo=validated_serial,
        should_transcribe_warranty=should_transcribe_warranty,
    )

    # Final warrantyText value
    final_warranty_text: Optional[str] = None
    if warranty_pdf_text:
        final_warranty_text = warranty_pdf_text
    elif should_transcribe_warranty:
        transcribed = (raw_output.transcribedWarrantyText or "").strip()
        final_warranty_text = transcribed if transcribed else None
        if not final_warranty_text:
            warranty_text_source = "none"

    logger.info(
        "Extraction completed (model=%s, warrantyTextSource=%s, uid_present=%s).",
        model_used,
        warranty_text_source,
        bool(user.get("uid")),
    )

    return build_extraction_response(
        raw_output,
        warranty_text=final_warranty_text,
        warranty_text_source=warranty_text_source,
        model_used=model_used,
    )


@app.post("/api/assess", response_model=AssessResponse)
async def assess_fault(
    payload: AssessRequest,
    user: dict = Depends(verify_firebase_token),
) -> AssessResponse:
    """Assess a reported fault against warranty clauses/text without reading Firestore."""
    fault_text = (payload.faultText or "").strip()
    if not fault_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please describe the fault before running the assessment.",
        )

    fault_photo = None
    if payload.faultPhoto:
        fault_photo = decode_and_validate_image_data_url(
            payload.faultPhoto, "Fault photo"
        )

    # Recalculate warranty status & days left in code (Asia/Kolkata, month ends handled)
    (
        warranty_expiry,
        warranty_days_left,
        warranty_status,
        today_ist,
    ) = recalculate_warranty_status(
        purchase_date_str=payload.purchaseDate,
        warranty_months=payload.warrantyMonths,
        warranty_expiry_str=payload.warrantyExpiry,
    )

    product_context = {
        "productName": payload.productName,
        "brand": payload.brand,
        "modelNumber": payload.modelNumber,
        "serialNumber": payload.serialNumber,
        "invoiceNumber": payload.invoiceNumber,
        "sellerName": payload.sellerName,
        "purchaseDate": payload.purchaseDate,
    }

    raw_output, model_used = await run_in_threadpool(
        assess_fault_with_gemini,
        fault_text=fault_text,
        fault_photo=fault_photo,
        clauses=payload.clauses,
        warranty_text=payload.warrantyText,
        warranty_status=warranty_status,
        warranty_expiry=warranty_expiry,
        warranty_days_left=warranty_days_left,
        product_context=product_context,
    )

    logger.info(
        "Fault assessment completed (model=%s, warrantyStatus=%s, uid_present=%s).",
        model_used,
        warranty_status,
        bool(user.get("uid")),
    )

    return build_assessment_response(
        raw_output,
        warranty_text=payload.warrantyText,
        warranty_expiry=warranty_expiry,
        warranty_days_left=warranty_days_left,
        warranty_status=warranty_status,
        today_ist=today_ist,
        model_used=model_used,
    )


# Unknown /api/* routes always return JSON 404 (never index.html)
@app.api_route("/api/{full_path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def api_not_found(full_path: str) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={"detail": f"API endpoint '/api/{full_path}' not found."},
    )


# Static frontend serving & SPA fallback
STATIC_DIR = get_static_dir()
ASSETS_DIR = os.path.join(STATIC_DIR, "assets")
if os.path.isdir(ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=ASSETS_DIR), name="assets")


@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found.")

    index_file = os.path.join(STATIC_DIR, "index.html")
    if not os.path.isfile(index_file):
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={
                "message": "BillBuddy AI backend is running. Build the frontend to serve the web app."
            },
        )

    # Prevent path traversal when serving static files
    if full_path:
        real_static = os.path.realpath(STATIC_DIR)
        candidate = os.path.realpath(os.path.join(STATIC_DIR, full_path))
        if candidate.startswith(real_static + os.sep) and os.path.isfile(candidate):
            return FileResponse(candidate)

    # SPA fallback so /p/:passportId works on direct open/refresh
    return FileResponse(index_file)
