import React, { useRef, useState } from "react";
import { assessFault } from "../api";
import { fileToDataUrl, formatBytes, prepareFileForUpload } from "../imageUtils";

function CameraIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function CheckFileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}

function AlertCircleIcon({ className = "alert-icon" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

export default function FaultScreen({ user, passport, facts, onBack, onAssessed }) {
  const [faultText, setFaultText] = useState("");
  const [photoItem, setPhotoItem] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [textError, setTextError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handlePhotoChosen = async (rawFile) => {
    setPhotoError("");
    setSubmitError("");
    const mime = (rawFile.type || "").toLowerCase();
    const isPdf = mime === "application/pdf" || /\.pdf$/i.test(rawFile.name || "");
    if (isPdf) {
      setPhotoItem(null);
      setPhotoError("Please upload an image photo of the fault (JPEG, PNG, WebP, or HEIC).");
      return;
    }
    try {
      const prepared = await prepareFileForUpload(rawFile, "Fault photo");
      setPhotoItem(prepared);
    } catch (err) {
      setPhotoItem(null);
      setPhotoError(err.message || "Could not use this photo.");
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (file) handlePhotoChosen(file);
  };

  const handleAssess = async (e) => {
    if (e) e.preventDefault();
    setTextError("");
    setSubmitError("");

    const trimmed = faultText.trim();
    if (!trimmed) {
      setTextError("Please describe the fault before running the assessment.");
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      let faultPhotoDataUrl = null;
      if (photoItem && photoItem.file) {
        faultPhotoDataUrl = await fileToDataUrl(photoItem.file);
      }

      const assessment = await assessFault({
        idToken,
        faultText: trimmed,
        faultPhotoDataUrl,
        clauses: passport.clauses || [],
        warrantyText: passport.warrantyText || null,
        warrantyExpiry: facts.warrantyExpiry || passport.warrantyExpiry || null,
        warrantyStatus: facts.warrantyStatus || "unknown",
        purchaseDate: passport.purchaseDate || null,
        warrantyMonths: passport.warrantyMonths ?? null,
        productName: passport.productName || null,
        brand: passport.brand || null,
        modelNumber: passport.modelNumber || null,
        serialNumber: passport.serialNumber || passport.serialFromPhoto || null,
        invoiceNumber: passport.invoiceNumber || null,
        sellerName: passport.sellerName || null,
      });

      onAssessed(assessment, trimmed);
    } catch (err) {
      setSubmitError(
        err.message || "Could not assess the fault right now. Please retry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card narrow-container">
      <div className="progress-header">
        <div className="progress-top">
          <span className="mono-label">Step 3 of 4</span>
          <button
            type="button"
            className="link-btn"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeftIcon />
            Back to passport
          </button>
        </div>
        <div className="segments" role="progressbar" aria-valuenow={3} aria-valuemin={1} aria-valuemax={4} aria-label="Step 3 of 4">
          <span className="segment segment-done" />
          <span className="segment segment-done" />
          <span className="segment segment-done" />
          <span className="segment" />
        </div>
        <h2>Report a fault</h2>
        <p className="hint">
          Product:{" "}
          <strong>{passport.productName || "Unknown product"}</strong>
          {facts.warrantyStatus === "expired" && " (Warranty expired)"}
        </p>
      </div>

      {facts.warrantyStatus === "expired" && (
        <div className="alert alert-error" role="status">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>
              <strong>Warranty expired</strong>
              {facts.warrantyExpiry ? ` on ${facts.warrantyExpiry}` : ""}. You can
              still assess the fault, but it will not be marked as potentially covered.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleAssess} className="upload-form">
        <div className="form-group">
          <div className="dropzone-heading">
            <label htmlFor="fault-textarea" className="file-label">
              Describe the fault
            </label>
            <span className="pill pill-orange">Required</span>
          </div>
          <p className="hint">
            Explain what happened, when it started, and any visible damage or error message.
          </p>
          <textarea
            id="fault-textarea"
            className="textarea-input"
            rows={5}
            maxLength={4000}
            value={faultText}
            placeholder="Example: The kettle stopped heating yesterday morning after normal use. No liquid entered the base and there is no physical crack."
            onChange={(e) => {
              setFaultText(e.target.value);
              if (textError) setTextError("");
            }}
            disabled={submitting}
          />
          {textError && (
            <p className="field-error" role="alert">
              <AlertCircleIcon className="btn-icon" />
              <span>{textError}</span>
            </p>
          )}
        </div>

        <div className={`dropzone ${photoItem ? "dropzone-success" : ""} ${photoError ? "dropzone-error" : ""}`}>
          <div className="dropzone-top">
            <div>
              <div className="dropzone-heading">
                <span className="file-label">Fault photo</span>
                <span className="pill pill-neutral">Optional</span>
              </div>
              <p className="hint">
                Image only, max 4 MB. Compressed in your browser before sending.
              </p>
            </div>
            {photoItem && (
              <button
                type="button"
                className="link-btn link-btn-danger"
                onClick={() => setPhotoItem(null)}
                disabled={submitting}
              >
                Remove
              </button>
            )}
          </div>

          <div className="file-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden-input"
              onChange={handleFileInputChange}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden-input"
              aria-label="Take photo of the fault"
              onChange={handleFileInputChange}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              disabled={submitting}
            >
              <UploadIcon />
              {photoItem ? "Replace photo" : "Choose photo"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => cameraInputRef.current && cameraInputRef.current.click()}
              disabled={submitting}
            >
              <CameraIcon />
              Take photo
            </button>
          </div>

          {photoItem && (
            <div className="file-success-bar" role="status">
              <CheckFileIcon />
              <div className="file-success-info">
                <div className="file-success-name">{photoItem.file.name}</div>
                <div className="file-success-meta">
                  {photoItem.compressed
                    ? `Compressed from ${formatBytes(photoItem.originalSize)} to ${formatBytes(photoItem.finalSize)}`
                    : formatBytes(photoItem.finalSize)}
                </div>
              </div>
            </div>
          )}

          {photoError && (
            <p className="field-error" role="alert">
              <AlertCircleIcon className="btn-icon" />
              <span>{photoError}</span>
            </p>
          )}
        </div>

        {submitError && (
          <div className="alert alert-error" role="alert">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>{submitError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleAssess()}
                disabled={submitting}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-full submit-btn"
          disabled={submitting || !faultText.trim()}
          aria-busy={submitting}
        >
          {submitting && <span className="spinner" aria-hidden="true" />}
          {submitting ? "Assessing fault with Gemini..." : "Assess fault"}
        </button>
      </form>
    </section>
  );
}
