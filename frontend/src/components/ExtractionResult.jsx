import React from "react";

const FIELD_LABELS = [
  ["productName", "Product name"],
  ["brand", "Brand"],
  ["modelNumber", "Model number"],
  ["serialNumber", "Serial number (from bill/warranty)"],
  ["serialFromPhoto", "Serial number (from photo)"],
  ["sellerName", "Seller name"],
  ["invoiceNumber", "Invoice number"],
  ["purchaseDate", "Purchase date"],
  ["warrantyMonths", "Warranty duration (months)"],
  ["returnDays", "Return window (days)"],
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

export default function ExtractionResult({ result, meta, onUploadAnother, onBackHome }) {
  const uncertainSet = new Set(result.uncertainFields || []);
  const clauses = result.clauses || [];

  return (
    <section className="card">
      <div className="section-top">
        <h2>Extraction result</h2>
        <button type="button" className="link-btn" onClick={onBackHome}>
          Home
        </button>
      </div>

      <p className="notice-banner">
        Step 1 preview only — nothing has been saved to Firestore yet.
      </p>

      {result.serialMismatch && (
        <div className="alert alert-error" role="alert">
          <strong>Serial number mismatch detected:</strong> The serial number on
          the bill/warranty does not match the serial number read from the photo.
          Please verify both numbers before creating a passport.
        </div>
      )}

      {uncertainSet.size > 0 && (
        <div className="alert alert-warn" role="status">
          <strong>Flagged / missing fields ({uncertainSet.size}):</strong>{" "}
          {Array.from(uncertainSet).join(", ")}
        </div>
      )}

      <h3>Calculated dates (India time / Asia/Kolkata)</h3>
      <p className="hint">
        Calculated by server code on {result.todayIst}, not by AI.
      </p>
      <dl className="details-list">
        <div className="detail-row">
          <dt>Warranty expiry</dt>
          <dd>
            <strong>{displayValue(result.warrantyExpiry)}</strong>{" "}
            <span className={`status-pill status-${result.warrantyStatus}`}>
              {result.warrantyStatus}
            </span>
          </dd>
        </div>
        <div className="detail-row">
          <dt>Warranty days left</dt>
          <dd>{formatDaysLeft(result.warrantyDaysLeft, result.warrantyExpiry)}</dd>
        </div>
        <div className="detail-row">
          <dt>Return by</dt>
          <dd>
            <strong>{displayValue(result.returnBy)}</strong>{" "}
            <span className={`status-pill status-${result.returnStatus}`}>
              {result.returnStatus}
            </span>
          </dd>
        </div>
        <div className="detail-row">
          <dt>Return days left</dt>
          <dd>{formatDaysLeft(result.returnDaysLeft, result.returnBy)}</dd>
        </div>
      </dl>

      <h3>Extracted fields</h3>
      <dl className="details-list">
        {FIELD_LABELS.map(([key, label]) => {
          const isUncertain = uncertainSet.has(key);
          const rawVal = result[key];
          const isMissing = rawVal === null || rawVal === undefined || rawVal === "";
          return (
            <div
              key={key}
              className={`detail-row ${isUncertain ? "detail-row-flagged" : ""}`}
            >
              <dt>
                {label}{" "}
                {isUncertain && <span className="badge badge-warn">Flagged</span>}
              </dt>
              <dd className={isMissing ? "muted" : ""}>
                {displayValue(rawVal)}
                {key === "serialFromPhoto" && isMissing && meta && !meta.hasSerialPhoto && (
                  <span className="hint-inline"> (no serial photo uploaded)</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      <h3>Warranty text source</h3>
      <p className="detail-meta">
        <code>warrantyTextSource</code>: <strong>{result.warrantyTextSource}</strong>{" "}
        | Model used: <strong>{result.modelUsed}</strong>
        {result.unverifiedQuotesRemoved > 0 && (
          <> | Unverified quotes removed: <strong>{result.unverifiedQuotesRemoved}</strong></>
        )}
      </p>

      {result.warrantyText && (
        <details className="warranty-text-box">
          <summary>View extracted warranty text</summary>
          <pre className="warranty-text-pre">{result.warrantyText}</pre>
        </details>
      )}

      <h3>Warranty clauses ({clauses.length})</h3>
      {clauses.length === 0 ? (
        <p className="muted">
          No warranty clauses were verified/found.
        </p>
      ) : (
        <ul className="clause-list">
          {clauses.map((clause, idx) => (
            <li key={`${clause.type}-${idx}`} className={`clause-item clause-${clause.type}`}>
              <div className="clause-header">
                <span className={`clause-tag tag-${clause.type}`}>{clause.type}</span>
                {clause.section && <span className="muted">{clause.section}</span>}
              </div>
              <blockquote>&ldquo;{clause.quote}&rdquo;</blockquote>
            </li>
          ))}
        </ul>
      )}

      <p className="disclaimer">
        An active warranty does not mean every fault is covered. The service
        centre makes the final claim decision.
      </p>

      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={onUploadAnother}>
          Scan another bill
        </button>
        <button type="button" className="btn btn-secondary" onClick={onBackHome}>
          Back to home
        </button>
      </div>
    </section>
  );
}
