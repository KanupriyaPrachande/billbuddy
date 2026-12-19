import React, { useRef, useState } from "react";
import { formatBytes, prepareFileForUpload } from "../imageUtils";
import { extractBill } from "../api";

function FileInputSlot({ id, label, required, hint, item, error, onFileChosen, onClear }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleChange = (event) => {
    const chosen = event.target.files && event.target.files[0];
    event.target.value = "";
    if (chosen) {
      onFileChosen(chosen);
    }
  };

  return (
    <div className="file-slot">
      <div className="file-slot-header">
        <label htmlFor={id} className="file-label">
          {label} {required ? <span className="badge badge-req">Required</span> : <span className="badge badge-opt">Optional</span>}
        </label>
        {item && (
          <button type="button" className="link-btn" onClick={onClear}>
            Remove
          </button>
        )}
      </div>
      <p className="hint">{hint}</p>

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
          onChange={handleChange}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
        >
          {item ? "Replace file" : "Choose image or PDF"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => cameraInputRef.current && cameraInputRef.current.click()}
        >
          Take photo
        </button>
      </div>

      {item && (
        <p className="file-meta">
          <strong>{item.file.name}</strong> ({formatBytes(item.finalSize)}
          {item.compressed ? `, compressed from ${formatBytes(item.originalSize)}` : ""})
        </p>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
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
    <section className="card">
      <div className="section-top">
        <h2>Step 1: Capture documents</h2>
        <button type="button" className="link-btn" onClick={onBack} disabled={submitting}>
          Back to home
        </button>
      </div>
      <p className="hint">
        Accepted: images (JPEG, PNG, WebP, HEIC) or PDF. Max 4 MB per file.
        Images are compressed in your browser before upload.
      </p>

      <form onSubmit={handleExtract} className="upload-form">
        <FileInputSlot
          id="bill-input"
          label="Bill / Invoice"
          required
          hint="Clear photo or PDF of the purchase bill."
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
          item={serialPhoto}
          error={slotErrors.serialPhoto}
          onFileChosen={(file) =>
            handleSelect("serialPhoto", "Serial number photo", setSerialPhoto, file)
          }
          onClear={() => setSerialPhoto(null)}
        />

        {submitError && (
          <div className="alert alert-error" role="alert">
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
        )}

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={submitting || !bill}
        >
          {submitting ? "Extracting details with Gemini..." : "Extract details"}
        </button>
      </form>
    </section>
  );
}
