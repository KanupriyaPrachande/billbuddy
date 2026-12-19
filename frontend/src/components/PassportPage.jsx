import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { computeWarrantyFacts } from "../dateUtils";
import {
  getPassportById,
  listPassportClaims,
  listPassportFiles,
  markPassportClaimSent,
} from "../firestoreService";
import FaultScreen from "./FaultScreen";
import VerdictScreen from "./VerdictScreen";
import ClaimDraftScreen from "./ClaimDraftScreen";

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

function getDaysBadgeInfo(facts) {
  if (!facts.warrantyExpiry || facts.warrantyDaysLeft === null) {
    return { className: "days-unknown", value: "Unknown", label: "Warranty" };
  }
  if (facts.warrantyDaysLeft < 0) {
    return {
      className: "days-expired",
      value: `${Math.abs(facts.warrantyDaysLeft)}d ago`,
      label: "Expired",
    };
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

function verdictPill(verdict) {
  if (verdict === "Potentially covered") return "pill pill-success";
  if (verdict === "Likely excluded") return "pill pill-maroon";
  return "pill pill-orange";
}

function clausePillClass(type) {
  if (type === "covered") return "pill pill-mono pill-success";
  if (type === "excluded") return "pill pill-mono pill-maroon";
  return "pill pill-mono pill-teal";
}

function formatTimestamp(ts) {
  if (!ts || typeof ts.toDate !== "function") return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(ts.toDate());
  } catch {
    return "";
  }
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

function AlertTriangleIcon() {
  return (
    <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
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

export default function PassportPage({
  passportId,
  user,
  authReady,
  firebaseConfigured,
  onSignIn,
  onBackToPassports,
  onBackHome,
  saveNotice,
  onClearSaveNotice,
}) {
  const [loading, setLoading] = useState(true);
  const [accessState, setAccessState] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [passport, setPassport] = useState(null);
  const [files, setFiles] = useState([]);
  const [claims, setClaims] = useState([]);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const [subView, setSubView] = useState("passport");
  const [assessment, setAssessment] = useState(null);
  const [draftInitialEmpty, setDraftInitialEmpty] = useState(false);

  const [markingSent, setMarkingSent] = useState(false);
  const [actionError, setActionError] = useState("");

  const qrUrl = `${window.location.origin}/p/${passportId}`;

  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    setLoadError("");
    setAccessState("loading");
    try {
      const res = await getPassportById(passportId, user.uid);
      if (res.status !== "ok") {
        setAccessState(res.status);
        setPassport(null);
        setLoading(false);
        return;
      }
      setPassport(res.passport);
      setAccessState("ok");

      const [fileList, claimList] = await Promise.all([
        listPassportFiles(passportId).catch(() => []),
        listPassportClaims(passportId).catch(() => []),
      ]);
      setFiles(fileList);
      setClaims(claimList);
    } catch (err) {
      setAccessState("error");
      setLoadError(err.message || "Could not load passport.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      loadAll();
    } else if (authReady && !user) {
      setLoading(false);
    }
  }, [authReady, user, passportId]);

  useEffect(() => {
    let active = true;
    if (accessState === "ok") {
      QRCode.toDataURL(qrUrl, {
        width: 260,
        margin: 2,
        color: { dark: "#052F45", light: "#FFFFFF" },
      })
        .then((url) => {
          if (active) setQrDataUrl(url);
        })
        .catch(() => {
          if (active) setQrDataUrl("");
        });
    }
    return () => {
      active = false;
    };
  }, [accessState, qrUrl]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `billbuddy-qr-${passportId.slice(0, 8)}.png`;
    link.click();
  };

  const handleMarkAsSent = async () => {
    setActionError("");
    setMarkingSent(true);
    try {
      await markPassportClaimSent(passportId);
      setPassport((prev) => (prev ? { ...prev, claimStatus: "sent" } : prev));
    } catch {
      setActionError("Could not update claim status. Please retry.");
    } finally {
      setMarkingSent(false);
    }
  };

  if (!authReady) {
    return (
      <section className="card narrow-container">
        <p className="muted">Checking sign-in status...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="card narrow-container" style={{ textAlign: "center" }}>
        <span className="pill pill-teal">Protected passport</span>
        <h2 style={{ marginTop: "12px" }}>Sign in to view this passport</h2>
        <p className="hint" style={{ maxWidth: "460px", margin: "8px auto 24px" }}>
          A QR tag is a shortcut, not proof of ownership. Sign in as the owner to
          continue to this passport.
        </p>
        <div className="button-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-google"
            onClick={onSignIn}
            disabled={!firebaseConfigured}
          >
            Sign in with Google
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBackHome}>
            Back to home
          </button>
        </div>
      </section>
    );
  }

  if (loading || accessState === "loading") {
    return (
      <section className="card narrow-container">
        <div className="loading-panel" role="status">
          <p className="loading-panel-title">Loading passport...</p>
          <div className="skeleton-line skeleton-w-95" />
          <div className="skeleton-line skeleton-w-60" />
        </div>
      </section>
    );
  }

  if (accessState === "forbidden") {
    return (
      <section className="card narrow-container">
        <div className="alert alert-error" role="alert">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>
              <strong>Only the owner can view this passport</strong>
            </p>
          </div>
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-secondary" onClick={onBackToPassports}>
            My passports
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBackHome}>
            Home
          </button>
        </div>
      </section>
    );
  }

  if (accessState === "not_found") {
    return (
      <section className="card narrow-container">
        <h2>Passport not found</h2>
        <p className="muted">We could not find a passport for this QR link.</p>
        <div className="button-row">
          <button type="button" className="btn btn-secondary" onClick={onBackToPassports}>
            My passports
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBackHome}>
            Home
          </button>
        </div>
      </section>
    );
  }

  if (accessState === "error") {
    return (
      <section className="card narrow-container">
        <div className="alert alert-error" role="alert">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>{loadError}</p>
            <button type="button" className="btn btn-secondary" onClick={loadAll}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  const facts = computeWarrantyFacts(passport);

  if (subView === "fault") {
    return (
      <FaultScreen
        user={user}
        passport={passport}
        facts={facts}
        onBack={() => setSubView("passport")}
        onAssessed={(res) => {
          setAssessment(res);
          setSubView("verdict");
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  if (subView === "verdict" && assessment) {
    return (
      <VerdictScreen
        assessment={assessment}
        onOpenDraft={() => {
          setDraftInitialEmpty(false);
          setSubView("draft");
          window.scrollTo({ top: 0 });
        }}
        onDraftAnyway={() => {
          setDraftInitialEmpty(true);
          setSubView("draft");
          window.scrollTo({ top: 0 });
        }}
        onReportAgain={() => setSubView("fault")}
        onBackToPassport={() => setSubView("passport")}
      />
    );
  }

  if (subView === "draft" && assessment) {
    return (
      <ClaimDraftScreen
        passportId={passportId}
        assessment={assessment}
        initialEmpty={draftInitialEmpty}
        onBackToVerdict={() => setSubView("verdict")}
        onSaved={async () => {
          setSubView("passport");
          await loadAll();
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const daysBadge = getDaysBadgeInfo(facts);
  const brandModel = [passport.brand, passport.modelNumber].filter(Boolean).join(" · ");
  const clauses = passport.clauses || [];

  return (
    <div className="result-stack narrow-container">
      <div className="result-top-bar no-print">
        <button type="button" className="link-btn" onClick={onBackToPassports}>
          <ArrowLeftIcon />
          My passports
        </button>
        <button type="button" className="link-btn" onClick={onBackHome}>
          Home
        </button>
      </div>

      {saveNotice && saveNotice.duplicateSerial && (
        <div className="alert alert-warn no-print" role="status">
          <AlertTriangleIcon />
          <div className="alert-body">
            <p>
              <strong>Duplicate serial number detected:</strong> This brand and serial
              number is already registered. Your passport was saved with a duplicate flag.
            </p>
          </div>
        </div>
      )}

      {saveNotice && saveNotice.skippedFiles && saveNotice.skippedFiles.length > 0 && (
        <div className="alert alert-warn no-print" role="status">
          <AlertTriangleIcon />
          <div className="alert-body">
            <p>
              Passport saved, but these files exceeded 600 KB and were not stored:{" "}
              {saveNotice.skippedFiles.join(", ")}.
            </p>
            <button type="button" className="link-btn" onClick={onClearSaveNotice}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Digital Passport Card */}
      <section className="card passport-hero-card no-print">
        <div className="passport-band">
          <div className="summary-product">
            <div className="dropzone-heading">
              <span className="passport-band-eyebrow">Digital Warranty Passport</span>
              <span className="pill pill-mono pill-on-teal">
                Claim: {passport.claimStatus || "none"}
              </span>
            </div>
            <h2 className="passport-band-name">
              {passport.productName || "Unknown product"}
            </h2>
            <p className="passport-band-meta">
              {brandModel || "Brand / model unknown"}
            </p>
          </div>

          <div className={`days-ring ${daysBadge.className}`}>
            <span className="days-ring-value">{daysBadge.value}</span>
            <span className="days-ring-label">{daysBadge.label}</span>
          </div>
        </div>

        <div className="passport-band-body">
          <div className="summary-dates">
            <div className="date-stat">
              <div className="date-stat-label">Warranty expiry</div>
              <div className="date-stat-value">
                {facts.warrantyExpiry || <span className="is-unknown">Unknown</span>}
              </div>
            </div>
            <div className="date-stat">
              <div className="date-stat-label">Return by</div>
              <div className="date-stat-value">
                {facts.returnBy || <span className="is-unknown">Unknown</span>}
              </div>
            </div>
          </div>

          <div className="result-actions">
            <button
              type="button"
              className="btn btn-orange"
              onClick={() => {
                setAssessment(null);
                setSubView("fault");
                window.scrollTo({ top: 0 });
              }}
            >
              Report a fault
              <ArrowRightIcon />
            </button>
          </div>
        </div>
      </section>

      {passport.duplicateSerial && (
        <div className="alert alert-warn no-print" role="status">
          <AlertTriangleIcon />
          <div className="alert-body">
            <p>
              <strong>Duplicate serial flag:</strong> Another passport shares this
              normalized brand &amp; serial key.
            </p>
          </div>
        </div>
      )}

      {passport.serialMismatch && (
        <div className="alert alert-error no-print" role="alert">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>
              <strong>Serial number mismatch:</strong> The serial on the bill differs
              from the serial read from the photo.
            </p>
          </div>
        </div>
      )}

      {/* QR Code card (ONLY this section prints, with product name & model) */}
      <section className="card qr-card">
        <div className="print-only-meta">
          <p className="print-only-title">{passport.productName || "BillBuddy Passport"}</p>
          {brandModel && <p className="print-only-model">{brandModel}</p>}
        </div>

        <div className="qr-layout">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Passport QR code" className="qr-image" />
          ) : (
            <div className="qr-placeholder">Generating QR...</div>
          )}
          <div className="qr-info no-print">
            <h3>Passport QR tag</h3>
            <p className="hint">
              Print and stick on the product or box. Opens in any phone browser.
            </p>
            <p className="qr-url-text">{qrUrl}</p>
            <p className="hint">A QR tag is a shortcut, not proof of ownership.</p>
            <div className="button-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
              >
                Download
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => window.print()}
              >
                Print
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Claims section */}
      <section className="card no-print">
        <div className="section-header-row">
          <h3>Claims ({claims.length})</h3>
          {passport.claimStatus === "drafted" && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleMarkAsSent}
              disabled={markingSent}
            >
              {markingSent ? "Updating..." : "Mark as sent"}
            </button>
          )}
        </div>

        {actionError && (
          <div className="alert alert-error" role="alert">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>{actionError}</p>
            </div>
          </div>
        )}

        {claims.length === 0 ? (
          <p className="muted">
            No saved claim drafts yet. Click <strong>Report a fault</strong> above to
            assess an issue and draft a claim.
          </p>
        ) : (
          <ul className="claims-list">
            {claims.map((claim) => (
              <li key={claim.id} className="claim-card">
                <div className="clause-header">
                  <span className={verdictPill(claim.verdict)}>{claim.verdict}</span>
                  <span className="clause-section">{formatTimestamp(claim.createdAt)}</span>
                </div>
                <p className="claim-subject">
                  {claim.subject || <span className="is-unknown">No subject</span>}
                </p>
                <p className="claim-reason">{claim.reason}</p>
                <details className="warranty-details">
                  <summary>
                    <span>View draft email &amp; quotes</span>
                    <ChevronDownIcon />
                  </summary>
                  <div className="warranty-details-content">
                    <pre className="warranty-text-pre">{claim.body || ""}</pre>
                    {Array.isArray(claim.quotes) && claim.quotes.length > 0 && (
                      <ul className="clause-list" style={{ marginTop: "12px" }}>
                        {claim.quotes.map((q, idx) => (
                          <li key={idx} className="clause-card">
                            {q.section && (
                              <span className="clause-section">{q.section}</span>
                            )}
                            <blockquote className="clause-quote">{q.quote}</blockquote>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Details grid */}
      <section className="card no-print">
        <h3>Product &amp; invoice details</h3>
        <dl className="tiles-grid" style={{ marginTop: "12px" }}>
          {FIELD_LABELS.map(([key, label]) => {
            const val = passport[key];
            const isMissing = val === null || val === undefined || val === "";
            return (
              <div key={key} className="detail-tile">
                <dt>{label}</dt>
                <dd className={isMissing ? "is-unknown" : ""}>{displayValue(val)}</dd>
              </div>
            );
          })}
        </dl>
      </section>

      {/* Stored files */}
      <section className="card no-print">
        <h3>Stored photos &amp; documents ({files.length})</h3>
        {files.length === 0 ? (
          <p className="muted">No files stored for this passport.</p>
        ) : (
          <div className="files-grid">
            {files.map((f) => (
              <div key={f.id} className="stored-file-card">
                <div className="stored-file-label">{f.label || f.role}</div>
                {f.mimeType && f.mimeType.startsWith("image/") && f.dataUrl ? (
                  <img src={f.dataUrl} alt={f.name} className="stored-file-img" />
                ) : (
                  <p className="muted">{f.name}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clauses */}
      <section className="card no-print">
        <div className="section-header-row">
          <h3>Warranty clauses ({clauses.length})</h3>
          <span className="pill pill-neutral">
            Source: {passport.warrantyTextSource || "none"}
          </span>
        </div>

        {passport.warrantyText && (
          <details className="warranty-details">
            <summary>
              <span>View warranty text</span>
              <ChevronDownIcon />
            </summary>
            <div className="warranty-details-content">
              <pre className="warranty-text-pre">{passport.warrantyText}</pre>
            </div>
          </details>
        )}

        <div style={{ marginTop: "16px" }}>
          {clauses.length === 0 ? (
            <p className="muted">No warranty clauses stored.</p>
          ) : (
            <ul className="clause-list">
              {clauses.map((c, idx) => (
                <li key={idx} className={`clause-card clause-${c.type}`}>
                  <div className="clause-header">
                    <span className={clausePillClass(c.type)}>{c.type}</span>
                    {c.section && <span className="clause-section">{c.section}</span>}
                  </div>
                  <blockquote className="clause-quote">{c.quote}</blockquote>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="disclaimer">
          An active warranty does not mean every fault is covered. The service centre
          makes the final claim decision.
        </p>
      </section>
    </div>
  );
}
