import React from "react";

function verdictChipClass(verdict) {
  if (verdict === "Potentially covered") return "verdict-chip verdict-covered";
  if (verdict === "Likely excluded") return "verdict-chip verdict-excluded";
  return "verdict-chip verdict-unclear";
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

function ArrowLeftIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export default function VerdictScreen({
  assessment,
  onOpenDraft,
  onDraftAnyway,
  onReportAgain,
  onBackToPassport,
}) {
  const quotes = assessment.quotes || [];
  const missingEvidence = assessment.missingEvidence || [];
  const isExpired = assessment.warrantyStatus === "expired";
  const isExcluded = assessment.verdict === "Likely excluded";

  return (
    <div className="result-stack narrow-container">
      <div className="progress-header card">
        <div className="progress-top">
          <span className="mono-label">Step 4 of 4</span>
          <button type="button" className="link-btn" onClick={onBackToPassport}>
            <ArrowLeftIcon />
            Back to passport
          </button>
        </div>
        <div className="segments" role="progressbar" aria-valuenow={4} aria-valuemin={1} aria-valuemax={4} aria-label="Step 4 of 4">
          <span className="segment segment-done" />
          <span className="segment segment-done" />
          <span className="segment segment-done" />
          <span className="segment segment-done" />
        </div>

        <div className="verdict-hero">
          <span className={verdictChipClass(assessment.verdict)}>
            {assessment.verdict}
          </span>
          <p className="verdict-reason">{assessment.reason}</p>
        </div>

        {isExpired && (
          <div className="alert alert-error" role="alert">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>
                <strong>Warranty expired</strong>
                {assessment.warrantyExpiry
                  ? ` on ${assessment.warrantyExpiry} (${Math.abs(
                      assessment.warrantyDaysLeft || 0
                    )} day${Math.abs(assessment.warrantyDaysLeft || 0) === 1 ? "" : "s"} ago).`
                  : "."}
              </p>
            </div>
          </div>
        )}

        <div className="chips-row">
          <span className="pill pill-neutral">
            Status: {assessment.warrantyStatus}
          </span>
          <span className="pill pill-neutral">
            Model: {assessment.modelUsed}
          </span>
          {assessment.quotesRemoved > 0 && (
            <span className="pill pill-orange">
              Unverified quotes dropped: {assessment.quotesRemoved}
            </span>
          )}
        </div>
      </div>

      <section className="card">
        <div className="section-header-row">
          <h3>Verified warranty quotes ({quotes.length})</h3>
        </div>
        {quotes.length === 0 ? (
          <p className="muted">
            No matching quotes were found in the warranty text.
          </p>
        ) : (
          <ul className="clause-list">
            {quotes.map((q, idx) => (
              <li key={idx} className="clause-card">
                <div className="clause-header">
                  <span className="pill pill-neutral">Verified quote</span>
                  {q.section && (
                    <span className="clause-section">{q.section}</span>
                  )}
                </div>
                <blockquote className="clause-quote">
                  {q.quote}
                </blockquote>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Still needed</h3>
        {missingEvidence.length === 0 ? (
          <p className="muted">No additional missing evidence noted.</p>
        ) : (
          <ul className="missing-list">
            {missingEvidence.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        <p className="disclaimer">
          The service centre makes the final decision.
        </p>

        <div className="result-actions">
          {isExcluded ? (
            <button type="button" className="btn btn-secondary" onClick={onDraftAnyway}>
              Draft anyway
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onOpenDraft}>
              Review claim draft
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onReportAgain}>
            Edit fault report
          </button>
        </div>
      </section>
    </div>
  );
}
