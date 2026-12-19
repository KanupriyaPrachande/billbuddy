import React, { useRef, useState } from "react";
import { formatBytes, prepareFileForUpload } from "../imageUtils";
import { extractBill } from "../api";

function BillIllus() {
  return (
    <svg className="dropzone-illus" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect width="52" height="52" rx="14" fill="#E3F4F5" />
      <path d="M16 12h20v28l-3.3-2.4-3.4 2.4-3.3-2.4-3.3 2.4-3.4-2.4L16 40V12Z" fill="#FFFFFF" stroke="#0A8A94" strokeWidth="2" />
      <rect x="20" y="18" width="12" height="2.8" rx="1.4" fill="#052F45" />
      <rect x="20" y="24" width="10" height="2.5" rx="1.25" fill="#7C909B" opacity="0.65" />
      <rect x="20" y="30" width="12" height="2.5" rx="1.25" fill="#0A8A94" opacity="0.7" />
    </svg>
  );
}

function WarrantyIllus() {
  return (
    <svg className="dropzone-illus" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect width="52" height="52" rx="14" fill="#FFF1E3" />
      <path d="M26 11l11 4.4v9.2c0 7.2-4.6 13.4-11 16.4-6.4-3-11-9.2-11-16.4v-9.2L26 11Z" fill="#FFFFFF" stroke="#E5700A" strokeWidth="2" strokeLinejoin="round" />
      <rect x="21" y="22" width="10" height="2.5" rx="1.25" fill="#052F45" />
      <rect x="21" y="27.5" width="7" height="2.5" rx="1.25" fill="#E5700A" opacity="0.75" />
    </svg>
  );
}

function SerialIllus() {
  return (
    <svg className="dropzone-illus" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect width="52" height="52" rx="14" fill="#F1F5F7" />
      <rect x="11" y="17" width="30" height="18" rx="4" fill="#FFFFFF" stroke="#052F45" strokeWidth="2" />
      <path d="M16 21v10M20 21v10M23 21v10M27 21v10M31 21v10M36 21v10" stroke="#052F45" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function UploadFileIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
      <circle cx="12" cy="13" r="3" />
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

function FileInputSlot({ id, label, required, hint, illus: Illus, item, error, onFileChosen, onClear }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleChange = (event) => {
    const chosen = event.target.files && event.target.files[0];
    event.target.value = "";
    if (chosen) {
      onFileChosen(chosen);
    }
  };

  const slotClass = [
    "dropzone",
    item ? "dropzone-success" : "",
    error ? "dropzone-error" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={slotClass}>
      <div className="dropzone-top">
        <div className="dropzone-title-row">
          <Illus />
          <div>
            <div className="dropzone-heading">
              <label htmlFor={id} className="file-label">
                {label}
              </label>
              {required ? (
                <span className="pill pill-orange">Required</span>
              ) : (
                <span className="pill pill-neutral">Optional</span>
              )}
            </div>
            <p className="hint">{hint}</p>
          </div>
        </div>
        {item && (
          <button
            type="button"
            className="link-btn link-btn-danger"
            onClick={onClear}
            aria-label={`Remove ${label}`}
          >
            Remove
          </button>
        )}
      </div>

      <div className="file-actions">
        <input
          id={id}
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden-input"
          onChange={handleChange}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden-input"
          aria-label={`Take photo for ${label}`}
          onChange={handleChange}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
        >
          <UploadFileIcon />
          {item ? "Replace file" : "Choose image or PDF"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => cameraInputRef.current && cameraInputRef.current.click()}
        >
          <CameraIcon />
          Take photo
        </button>
      </div>

      {item && (
        <div className="file-success-bar" role="status">
          <CheckFileIcon />
          <div className="file-success-info">
            <div className="file-success-name">{item.file.name}</div>
            <div className="file-success-meta">
              {item.compressed
                ? `Compressed from ${formatBytes(item.originalSize)} to ${formatBytes(item.finalSize)}`
                : formatBytes(item.finalSize)}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="field-error" role="alert">
          <AlertCircleIcon className="btn-icon" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default function UploadScreen({ user, onBack, onExtracted }) {
  const [bill, setBill] = useState(null);
  const [warranty, setWarranty] = useState(null);
  const [serialPhoto, setSerialPhoto] = useState(null);

  const [slotErrors, setSlotErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleSelect = async (key, label, setter, rawFile) => {
    setSubmitError("");
    setSlotErrors((prev) => ({ ...prev, [key]: "" }));
    try {
      const prepared = await prepareFileForUpload(rawFile, label);
      setter(prepared);
    } catch (err) {
      setter(null);
      setSlotErrors((prev) => ({
        ...prev,
        [key]: err.message || "Could not use this file.",
      }));
    }
  };

  const handleExtract = async (event) => {
    if (event) event.preventDefault();
    setSubmitError("");

    if (!bill) {
      setSlotErrors((prev) => ({
        ...prev,
        bill: "Please upload the bill or invoice first.",
      }));
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const result = await extractBill({
        idToken,
        bill: bill.file,
        warranty: warranty ? warranty.file : null,
        serialPhoto: serialPhoto ? serialPhoto.file : null,
      });
      onExtracted(result, {
        hasWarranty: Boolean(warranty),
        hasSerialPhoto: Boolean(serialPhoto),
        files: [
          bill ? { role: "bill", label: "Bill / Invoice", file: bill.file } : null,
          warranty ? { role: "warranty", label: "Warranty document", file: warranty.file } : null,
          serialPhoto ? { role: "serialPhoto", label: "Serial number photo", file: serialPhoto.file } : null,
        ].filter(Boolean),
      });
    } catch (err) {
      setSubmitError(
        err.message || "Extraction failed. Please check your files and retry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card narrow-container">
      <div className="progress-header">
        <div className="progress-top">
          <span className="mono-label">Step 1 of 4</span>
          <button
            type="button"
            className="link-btn"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeftIcon />
            Back to home
          </button>
        </div>
        <div className="segments" role="progressbar" aria-valuenow={1} aria-valuemin={1} aria-valuemax={4} aria-label="Step 1 of 4">
          <span className="segment segment-done" />
          <span className="segment" />
          <span className="segment" />
          <span className="segment" />
        </div>
        <h2>Upload your documents</h2>
        <p className="hint">
          Accepted: images (JPEG, PNG, WebP, HEIC) or PDF. Max 4 MB per file.
          Images are compressed in your browser before upload.
        </p>
      </div>

      <form onSubmit={handleExtract} className="upload-form">
        <FileInputSlot
          id="bill-input"
          label="Bill / Invoice"
          required
          hint="Clear photo or PDF of the purchase bill."
          illus={BillIllus}
          item={bill}
          error={slotErrors.bill}
          onFileChosen={(file) => handleSelect("bill", "Bill", setBill, file)}
          onClear={() => setBill(null)}
        />

        <FileInputSlot
          id="warranty-input"
          label="Warranty document"
          required={false}
          hint="Optional warranty card photo or PDF terms."
          illus={WarrantyIllus}
          item={warranty}
          error={slotErrors.warranty}
          onFileChosen={(file) =>
            handleSelect("warranty", "Warranty document", setWarranty, file)
          }
          onClear={() => setWarranty(null)}
        />

        <FileInputSlot
          id="serial-input"
          label="Serial number photo"
          required={false}
          hint="Optional photo of the serial/IMEI sticker on the product or box."
          illus={SerialIllus}
          item={serialPhoto}
          error={slotErrors.serialPhoto}
          onFileChosen={(file) =>
            handleSelect("serialPhoto", "Serial number photo", setSerialPhoto, file)
          }
          onClear={() => setSerialPhoto(null)}
        />

        {submitError && (
          <div className="alert alert-error" role="alert">
            <AlertCircleIcon />
            <div className="alert-body">
              <p>{submitError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleExtract()}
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
          disabled={submitting || !bill}
          aria-busy={submitting}
        >
          {submitting && <span className="spinner" aria-hidden="true" />}
          {submitting ? "Gemini is reading your documents..." : "Extract details"}
          {!submitting && <ArrowRightIcon />}
        </button>

        {submitting && (
          <div className="loading-panel" role="status" aria-live="polite">
            <p className="loading-panel-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A8A94" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9Z" />
              </svg>
              Gemini is reading your documents
            </p>
            <div className="skeleton-line skeleton-w-95" />
            <div className="skeleton-line skeleton-w-80" />
            <div className="skeleton-line skeleton-w-60" />
          </div>
        )}
      </form>
    </section>
  );
}
