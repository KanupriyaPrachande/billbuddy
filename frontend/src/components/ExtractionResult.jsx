import React, { useMemo, useState } from "react";
import { computeWarrantyFacts } from "../dateUtils";
import { savePassportWithFiles } from "../firestoreService";

const FIELD_DEFS = [
  ["productName", "Product name", "text"],
  ["brand", "Brand", "text"],
  ["modelNumber", "Model number", "text"],
  ["serialNumber", "Serial number (from bill/warranty)", "text"],
  ["serialFromPhoto", "Serial number (from photo)", "text"],
  ["sellerName", "Seller name", "text"],
  ["invoiceNumber", "Invoice number", "text"],
  ["purchaseDate", "Purchase date (YYYY-MM-DD)", "date"],
  ["warrantyMonths", "Warranty duration (months)", "number"],
  ["returnDays", "Return window (days)", "number"],
];

function displayValue(val) {
  if (val === null || val === undefined || val === "") return "Unknown";
  return String(val);
}

function formatDaysLeft(days, expiryDate) {
  if (expiryDate === null || days === null || days === undefined) {
    return "Unknown";
  }
  if (days === 0) return "Ends today";
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} left`;
  const ago = Math.abs(days);
  return `Expired ${ago} day${ago === 1 ? "" : "s"} ago`;
}

function getDaysBadgeInfo(facts) {
  if (!facts.warrantyExpiry || facts.warrantyDaysLeft === null) {
    return { className: "days-unknown", value: "Unknown", label: "Warranty" };
  }
  if (facts.warrantyDaysLeft < 0 || facts.warrantyStatus === "expired") {
    const ago = Math.abs(facts.warrantyDaysLeft);
    return { className: "days-expired", value: `${ago}d ago`, label: "Expired" };
  }
  if (facts.warrantyDaysLeft === 0) {
    return { className: "days-soon", value: "Today", label: "Ends today" };
  }
  if (facts.warrantyDaysLeft < 30) {
    return {
      className: "days-soon",
      value: `${facts.warrantyDaysLeft}`,
      label: facts.warrantyDaysLeft === 1 ? "Day left" : "Days left",
    };
  }
  return { className: "days-active", value: `${facts.warrantyDaysLeft}`, label: "Days left" };
}

function statusPillClass(status) {
  if (status === "active" || status === "eligible") return "pill pill-success";
  if (status === "expired") return "pill pill-maroon";
  return "pill pill-neutral";
}

function clausePillClass(type) {
  if (type === "covered") return "pill pill-mono pill-success";
  if (type === "excluded") return "pill pill-mono pill-maroon";
  return "pill pill-mono pill-teal";
}

function normalizeSerial(val) {
  return String(val || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function AlertTriangleIcon() {
  return (
    <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function AlertCircleIcon() {
  return (
    <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function buildInitialFields(result) {
  return {
    productName: result.productName ?? "",
    brand: result.brand ?? "",
    modelNumber: result.modelNumber ?? "",
    serialNumber: result.serialNumber ?? "",
    serialFromPhoto: result.serialFromPhoto ?? "",
    sellerName: result.sellerName ?? "",
    invoiceNumber: result.invoiceNumber ?? "",
    purchaseDate: result.purchaseDate ?? "",
    warrantyMonths:
      result.warrantyMonths !== null && result.warrantyMonths !== undefined
        ? String(result.warrantyMonths)
        : "",
    returnDays:
      result.returnDays !== null && result.returnDays !== undefined
        ? String(result.returnDays)
        : "",
  };
}

export default function ExtractionResult({
  user,
  result,
  meta,
  onUploadAnother,
  onBackHome,
  onPassportSaved,
}) {
  const [fields, setFields] = useState(() => buildInitialFields(result));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const uncertainSet = new Set(result.uncertainFields || []);
  const clauses = result.clauses || [];

  const liveFacts = useMemo(
    () =>
      computeWarrantyFacts({
        purchaseDate: fields.purchaseDate || null,
        warrantyMonths: fields.warrantyMonths === "" ? null : Number(fields.warrantyMonths),
        returnDays: fields.returnDays === "" ? null : Number(fields.returnDays),
      }),
    [fields.purchaseDate, fields.warrantyMonths, fields.returnDays]
  );

  const liveSerialMismatch = Boolean(
    fields.serialNumber.trim() &&
      fields.serialFromPhoto.trim() &&
      normalizeSerial(fields.serialNumber) !== normalizeSerial(fields.serialFromPhoto)
  );

  const daysBadge = getDaysBadgeInfo(liveFacts);
  const brandModel = [fields.brand.trim(), fields.modelNumber.trim()]
    .filter(Boolean)
    .join(" · ");

  const handleChange = (key, value) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const handleSavePassport = async () => {
    setSaveError("");
    setSaving(true);
    try {
      const cleanStr = (v) => {
        const s = String(v || "").trim();
        return s ? s : null;
      };
      const cleanInt = (v) => {
        if (v === "" || v === null || v === undefined) return null;
        const n = Number(v);
        return Number.isInteger(n) && n >= 0 ? n : null;
      };

      const passportData = {
        productName: cleanStr(fields.productName),
        brand: cleanStr(fields.brand),
        modelNumber: cleanStr(fields.modelNumber),
        serialNumber: cleanStr(fields.serialNumber),
        serialFromPhoto: cleanStr(fields.serialFromPhoto),
        sellerName: cleanStr(fields.sellerName),
        invoiceNumber: cleanStr(fields.invoiceNumber),
        purchaseDate: cleanStr(fields.purchaseDate),
        warrantyMonths: cleanInt(fields.warrantyMonths),
        returnDays: cleanInt(fields.returnDays),
        warrantyText: result.warrantyText || null,
        warrantyTextSource: result.warrantyTextSource || "none",
        clauses: clauses.map((c) => ({
          type: c.type,
          quote: c.quote,
          section: c.section || null,
        })),
        uncertainFields: result.uncertainFields || [],
        serialMismatch: liveSerialMismatch,
        warrantyExpiry: liveFacts.warrantyExpiry,
        returnBy: liveFacts.returnBy,
        modelUsed: result.modelUsed || null,
      };

      const saved = await savePassportWithFiles({
        ownerUid: user.uid,
        passportData,
        files: (meta && meta.files) || [],
      });

      onPassportSaved(saved);
    } catch (err) {
      setSaveError(
        err.message || "Could not save your passport right now. Please retry."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="result-stack narrow-container">
      <div className="card">
        <div className="progress-top">
          <span className="mono-label">Step 2 of 4</span>
          <button type="button" className="link-btn" onClick={onBackHome} disabled={saving}>
            <ArrowLeftIcon />
            Home
          </button>
        </div>
        <div className="segments" role="progressbar" aria-valuenow={2} aria-valuemin={1} aria-valuemax={4} aria-label="Step 2 of 4">
          <span className="segment segment-done" />
          <span className="segment segment-done" />
          <span className="segment" />
          <span className="segment" />
        </div>
        <h2>Review &amp; confirm details</h2>
        <p className="hint">
          Check flagged fields below, edit anything needed, then create your QR warranty passport.
        </p>
      </div>

      {/* Summary card */}
      <section className="card" aria-label="Warranty summary">
        <div className="summary-main">
          <div className="summary-product">
            <span className="mono-label">Passport preview</span>
            <h2 className="summary-product-name">
              {fields.productName.trim() ? (
                fields.productName.trim()
              ) : (
                <span className="is-unknown">Unknown product</span>
              )}
            </h2>
            <p className="summary-product-meta">
              {brandModel ? (
                brandModel
              ) : (
                <span className="is-unknown">Brand / model unknown</span>
              )}
            </p>
          </div>

          <div className={`days-ring ${daysBadge.className}`}>
            <span className="days-ring-value">{daysBadge.value}</span>
            <span className="days-ring-label">{daysBadge.label}</span>
          </div>
        </div>

        <div className="summary-dates">
          <div className="date-stat">
            <div className="date-stat-label">Warranty expiry</div>
            <div className="date-stat-value-row">
              <span className={`date-stat-value ${!liveFacts.warrantyExpiry ? "is-unknown" : ""}`}>
                {displayValue(liveFacts.warrantyExpiry)}
              </span>
              <span className={statusPillClass(liveFacts.warrantyStatus)}>
                {liveFacts.warrantyStatus}
              </span>
            </div>
            <p className="date-stat-sub">
              {formatDaysLeft(liveFacts.warrantyDaysLeft, liveFacts.warrantyExpiry)}
            </p>
          </div>

          <div className="date-stat">
            <div className="date-stat-label">Return by</div>
            <div className="date-stat-value-row">
              <span className={`date-stat-value ${!liveFacts.returnBy ? "is-unknown" : ""}`}>
                {displayValue(liveFacts.returnBy)}
              </span>
              <span className={statusPillClass(liveFacts.returnStatus)}>
                {liveFacts.returnStatus}
              </span>
            </div>
            <p className="date-stat-sub">
              {formatDaysLeft(liveFacts.returnDaysLeft, liveFacts.returnBy)}
            </p>
          </div>
        </div>

        <p className="hint">
          Calculated in code on {liveFacts.todayIst} (India time / Asia/Kolkata), not by AI.
        </p>
      </section>

      {liveSerialMismatch && (
        <div className="alert alert-error" role="alert">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>
              <strong>Serial number mismatch detected:</strong> The serial number on
              the bill/warranty does not match the serial number read from the photo.
              Please verify both numbers before creating a passport.
            </p>
          </div>
        </div>
      )}

      {uncertainSet.size > 0 && (
        <div className="alert alert-warn" role="status">
          <AlertTriangleIcon />
          <div className="alert-body">
            <p>
              <strong>Flagged / missing fields ({uncertainSet.size}):</strong>{" "}
              {Array.from(uncertainSet).join(", ")}
            </p>
          </div>
        </div>
      )}

      {/* Editable Details Grid */}
      <section className="card">
        <div className="section-header-row">
          <h3>Review &amp; confirm fields</h3>
          {uncertainSet.size > 0 && (
            <span className="pill pill-orange">{uncertainSet.size} to confirm</span>
          )}
        </div>

        <div className="tiles-grid">
          {FIELD_DEFS.map(([key, label, inputType]) => {
            const isUncertain = uncertainSet.has(key);
            const isMismatchField =
              liveSerialMismatch &&
              (key === "serialNumber" || key === "serialFromPhoto");
            const val = fields[key];
            const tileClass = [
              "detail-tile",
              isMismatchField
                ? "detail-tile-mismatch"
                : isUncertain
                ? "detail-tile-flagged"
                : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <div key={key} className={tileClass}>
                <label htmlFor={`field-${key}`} className="tile-label">
                  <span>{label}</span>
                  {isMismatchField ? (
                    <span className="pill pill-maroon">Mismatch</span>
                  ) : isUncertain ? (
                    <span className="pill pill-orange">Please confirm</span>
                  ) : null}
                </label>
                <input
                  id={`field-${key}`}
                  type={inputType}
                  min={inputType === "number" ? "0" : undefined}
                  step={inputType === "number" ? "1" : undefined}
                  className="text-input"
                  value={val}
                  placeholder="Unknown"
                  onChange={(e) => handleChange(key, e.target.value)}
                />
                {key === "serialFromPhoto" && !val && meta && !meta.hasSerialPhoto && (
                  <span className="hint-inline">No serial photo uploaded</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Warranty Source & Clauses */}
      <section className="card">
        <div className="section-header-row">
          <h3>Warranty clauses ({clauses.length})</h3>
        </div>

        <div className="chips-row">
          <span className="pill pill-neutral">Source: {result.warrantyTextSource}</span>
          <span className="pill pill-neutral">Model: {result.modelUsed}</span>
          {result.unverifiedQuotesRemoved > 0 && (
            <span className="pill pill-orange">
              Unverified quotes removed: {result.unverifiedQuotesRemoved}
            </span>
          )}
        </div>

        {result.warrantyText && (
          <details className="warranty-details">
            <summary>
              <span>View extracted warranty text</span>
              <ChevronDownIcon />
            </summary>
            <div className="warranty-details-content">
              <pre className="warranty-text-pre">{result.warrantyText}</pre>
            </div>
          </details>
        )}

        <div style={{ marginTop: "16px" }}>
          {clauses.length === 0 ? (
            <p className="muted">No warranty clauses were verified/found.</p>
          ) : (
            <ul className="clause-list">
              {clauses.map((clause, idx) => (
                <li
                  key={`${clause.type}-${idx}`}
                  className={`clause-card clause-${clause.type}`}
                >
                  <div className="clause-header">
                    <span className={clausePillClass(clause.type)}>{clause.type}</span>
                    {clause.section && (
                      <span className="clause-section">{clause.section}</span>
                    )}
                  </div>
                  <blockquote className="clause-quote">{clause.quote}</blockquote>
                </li>
              ))}
            </ul>
          )}
        </div>

        {saveError && (
          <div className="alert alert-error" role="alert">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>{saveError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleSavePassport}
                disabled={saving}
              >
                Retry save
              </button>
            </div>
          </div>
        )}

        <p className="disclaimer">
          An active warranty does not mean every fault is covered. The service
          centre makes the final claim decision.
        </p>

        <div className="result-actions">
          <button
            type="button"
            className="btn btn-orange"
            onClick={handleSavePassport}
            disabled={saving}
            aria-busy={saving}
          >
            {saving && <span className="spinner" aria-hidden="true" />}
            {saving ? "Saving passport..." : "Confirm & save passport"}
            {!saving && <ArrowRightIcon />}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onUploadAnother}
            disabled={saving}
          >
            Scan another bill
          </button>
        </div>
      </section>
    </div>
  );
}
