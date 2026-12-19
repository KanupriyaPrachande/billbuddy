from typing import Literal, Optional

from pydantic import BaseModel, Field

ClauseType = Literal["covered", "excluded", "condition"]
WarrantyTextSource = Literal["pdf_text", "transcribed", "none"]
WarrantyStatus = Literal["active", "expired", "unknown"]
ReturnStatus = Literal["eligible", "expired", "unknown"]


class WarrantyClause(BaseModel):
    type: ClauseType = Field(
        description="One of: covered, excluded, condition"
    )
    quote: str = Field(
        description="Verbatim quote from the warranty document or bill. Never paraphrase."
    )
    section: Optional[str] = Field(
        default=None,
        description="Section heading or clause number if shown, else null.",
    )


class GeminiExtractionOutput(BaseModel):
    """Schema passed directly to Gemini structured output."""

    productName: Optional[str] = Field(
        default=None,
        description="Full product name shown on the bill/warranty, or null if not clearly visible.",
    )
    brand: Optional[str] = Field(
        default=None,
        description="Brand/manufacturer name, or null if missing.",
    )
    modelNumber: Optional[str] = Field(
        default=None,
        description="Model number/code, or null if missing.",
    )
    serialNumber: Optional[str] = Field(
        default=None,
        description="Serial number or IMEI printed on the bill/invoice or warranty doc (NOT from the serial photo). Null if missing.",
    )
    serialFromPhoto: Optional[str] = Field(
        default=None,
        description="Serial number or IMEI read strictly from the uploaded serial number photo. Null if no serial photo was uploaded or unreadable.",
    )
    sellerName: Optional[str] = Field(
        default=None,
        description="Store or seller name on the invoice, or null if missing.",
    )
    invoiceNumber: Optional[str] = Field(
        default=None,
        description="Invoice/receipt/bill number, or null if missing.",
    )
    purchaseDate: Optional[str] = Field(
        default=None,
        description="Purchase date in YYYY-MM-DD format only. Null if missing or ambiguous.",
    )
    warrantyMonths: Optional[int] = Field(
        default=None,
        description="Total warranty duration in whole months (e.g., 1 year = 12). Null if not stated.",
    )
    returnDays: Optional[int] = Field(
        default=None,
        description="Return/replacement window in whole days if explicitly stated. Null if not stated.",
    )
    clauses: list[WarrantyClause] = Field(
        default_factory=list,
        description="Key warranty clauses (covered, excluded, condition) with verbatim quotes.",
    )
    uncertainFields: list[str] = Field(
        default_factory=list,
        description="List of field names that are missing, blurry, illegible, ambiguous, or uncertain.",
    )
    transcribedWarrantyText: Optional[str] = Field(
        default=None,
        description=(
            "Only fill when instructed to transcribe an uploaded warranty image/scanned PDF. "
            "Provide a faithful verbatim transcription of all readable warranty text. Otherwise null."
        ),
    )


class ExtractionResponse(BaseModel):
    productName: Optional[str] = None
    brand: Optional[str] = None
    modelNumber: Optional[str] = None
    serialNumber: Optional[str] = None
    serialFromPhoto: Optional[str] = None
    sellerName: Optional[str] = None
    invoiceNumber: Optional[str] = None
    purchaseDate: Optional[str] = None
    warrantyMonths: Optional[int] = None
    returnDays: Optional[int] = None
    clauses: list[WarrantyClause] = Field(default_factory=list)
    uncertainFields: list[str] = Field(default_factory=list)

    # Server-verified & calculated facts (never AI-calculated)
    warrantyText: Optional[str] = None
    warrantyTextSource: WarrantyTextSource = "none"
    warrantyExpiry: Optional[str] = None
    returnBy: Optional[str] = None
    warrantyDaysLeft: Optional[int] = None
    returnDaysLeft: Optional[int] = None
    warrantyStatus: WarrantyStatus = "unknown"
    returnStatus: ReturnStatus = "unknown"
    todayIst: str
    serialMismatch: bool = False
    unverifiedQuotesRemoved: int = 0
    modelUsed: str
