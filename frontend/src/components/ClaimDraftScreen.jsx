import React, { useState } from "react";
import { saveClaimDraft } from "../firestoreService";

function CopyIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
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

function ArrowLeftIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export default function ClaimDraftScreen({
  passportId,
  assessment,
  initialEmpty,
  onSaved,
  onBackToVerdict,
}) {
  const isExcluded = assessment.verdict === "Likely excluded";
  const [subject, setSubject] = useState(
    initialEmpty ? "" : assessment.claimSubject || ""
  );
  const [body, setBody] = useState(
    initialEmpty ? "" : assessment.claimBody || ""
  );
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const handleCopy = async () => {
    const fullText = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSaveError("Could not copy automatically. Please select and copy the text.");
    }
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleSave = async () => {
    setSaveError("");
    setSaving(true);
    try {
      await saveClaimDraft(passportId, {
        verdict: assessment.verdict,
        reason: assessment.reason,
        quotes: assessment.quotes || [],
        subject: subject.trim(),
        body: body.trim(),
      });
      onSaved();
    } catch (err) {
      setSaveError(
        err.message || "Could not save your claim draft. Please retry."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card narrow-container">
      <div className="screen-header">
        <div>
          <span className="mono-label">Claim draft</span>
          <h2>Review &amp; edit claim email</h2>
        </div>
        <button type="button" className="link-btn" onClick={onBackToVerdict} disabled={saving}>
          <ArrowLeftIcon />
          Back to verdict
        </button>
      </div>

      <div className="upload-form">
        {isExcluded && (
          <div className="alert alert-warn" role="status">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>
                This fault was assessed as <strong>Likely excluded</strong>, so the
                draft starts empty. Write your message below if you choose to proceed.
              </p>
            </div>
          </div>
        )}

          <div className="form-group">
            <label htmlFor="claim-subject" className="file-label">
              Subject
            </label>
            <input
              id="claim-subject"
              type="text"
              className="text-input"
              value={subject}
              placeholder="Warranty claim subject"
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="claim-body" className="file-label">
              Email body
            </label>
            <textarea
              id="claim-body"
              rows={11}
              className="textarea-input"
              value={body}
              placeholder="Write your warranty claim email here..."
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          {saveError && (
            <div className="alert alert-error" role="alert">
              <AlertCircleIcon />
              <div className="alert-body">
                <p>{saveError}</p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  Retry save
                </button>
              </div>
            </div>
          )}

          <div className="result-actions">
            <button type="button" className="btn btn-secondary" onClick={handleCopy}>
              <CopyIcon />
              {copied ? "Copied!" : "Copy"}
            </button>
            <a href={mailtoHref} className="btn btn-secondary">
              <MailIcon />
              Open in email
            </a>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
              aria-busy={saving}
            >
              {saving && <span className="spinner" aria-hidden="true" />}
              {saving ? "Saving draft..." : "Save draft"}
            </button>
          </div>

          <p className="disclaimer">
            Saving a draft marks the passport as <strong>drafted</strong>. It is never
            marked as sent automatically &mdash; press <strong>Mark as sent</strong> on
            the passport page after emailing. The service centre makes the final decision.
          </p>
      </div>
    </section>
  );
}
