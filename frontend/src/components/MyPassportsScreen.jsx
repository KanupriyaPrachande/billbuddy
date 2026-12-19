import React, { useEffect, useState } from "react";
import { computeWarrantyFacts } from "../dateUtils";
import { listMyPassports } from "../firestoreService";

function getBadgeClass(facts) {
  if (!facts.warrantyExpiry || facts.warrantyDaysLeft === null) return "pill pill-neutral";
  if (facts.warrantyDaysLeft < 0) return "pill pill-maroon";
  if (facts.warrantyDaysLeft < 30) return "pill pill-orange";
  return "pill pill-success";
}

function getBadgeText(facts) {
  if (!facts.warrantyExpiry || facts.warrantyDaysLeft === null) return "Unknown";
  if (facts.warrantyDaysLeft < 0) return `Expired ${Math.abs(facts.warrantyDaysLeft)}d ago`;
  if (facts.warrantyDaysLeft === 0) return "Ends today";
  return `${facts.warrantyDaysLeft}d left`;
}

function claimStatusPill(status) {
  if (status === "sent") return "pill pill-mono pill-success";
  if (status === "drafted") return "pill pill-mono pill-teal";
  return "pill pill-mono pill-neutral";
}

function PassportThumb({ facts }) {
  const accent =
    !facts.warrantyExpiry || facts.warrantyDaysLeft === null
      ? "#7C909B"
      : facts.warrantyDaysLeft < 0
      ? "#7A0F1E"
      : facts.warrantyDaysLeft < 30
      ? "#E5700A"
      : "#0A8A94";
  const bg =
    !facts.warrantyExpiry || facts.warrantyDaysLeft === null
      ? "#F1F5F7"
      : facts.warrantyDaysLeft < 0
      ? "#FBEAEC"
      : facts.warrantyDaysLeft < 30
      ? "#FFF1E3"
      : "#E3F4F5";

  return (
    <svg className="passport-thumb" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect width="52" height="52" rx="14" fill={bg} />
      <rect x="13" y="10" width="26" height="32" rx="6" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
      <path d="M26 17l7 2.8v5.5c0 4.2-2.9 7.8-7 9.6-4.1-1.8-7-5.4-7-9.6v-5.5L26 17Z" fill={bg} stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m23.5 25.6 1.8 1.8 3.6-3.7" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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

function AlertCircleIcon() {
  return (
    <svg className="alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

export default function MyPassportsScreen({ user, onOpenPassport, onNewUpload, onBackHome }) {
  const [passports, setPassports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const items = await listMyPassports(user.uid);
      setPassports(items);
    } catch {
      setError("Could not load your passports. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user.uid]);

  return (
    <section className="card">
      <div className="screen-header">
        <div>
          <span className="mono-label">Digital warranty wallet</span>
          <h2>My passports</h2>
        </div>
        <button type="button" className="link-btn" onClick={onBackHome}>
          <ArrowLeftIcon />
          Home
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircleIcon />
          <div className="alert-body">
            <p>{error}</p>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Retry
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading-panel" role="status">
          <p className="loading-panel-title">Loading your passports...</p>
          <div className="skeleton-line skeleton-w-95" />
          <div className="skeleton-line skeleton-w-60" />
        </div>
      ) : passports.length === 0 && !error ? (
        <div className="empty-state">
          <p className="muted">No passports saved yet. Upload a bill to create your first one.</p>
          <button type="button" className="btn btn-primary" onClick={onNewUpload}>
            Register a product
            <ArrowRightIcon />
          </button>
        </div>
      ) : (
        <div className="passports-grid">
          {passports.map((p) => {
            const facts = computeWarrantyFacts(p);
            const brandModel = [p.brand, p.modelNumber].filter(Boolean).join(" · ");
            return (
              <button
                key={p.id}
                type="button"
                className="passport-tile-card"
                onClick={() => onOpenPassport(p.id)}
              >
                <div className="passport-tile-head">
                  <PassportThumb facts={facts} />
                  <div>
                    <p className="passport-tile-title">
                      {p.productName || <span className="is-unknown">Unknown product</span>}
                    </p>
                    <p className="passport-tile-meta">
                      {brandModel || <span className="is-unknown">Brand / model unknown</span>}
                    </p>
                  </div>
                </div>
                <div className="passport-tile-chips">
                  <span className={getBadgeClass(facts)}>{getBadgeText(facts)}</span>
                  <span className={claimStatusPill(p.claimStatus || "none")}>
                    Claim: {p.claimStatus || "none"}
                  </span>
                  {p.duplicateSerial && (
                    <span className="pill pill-orange">Duplicate serial</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && passports.length > 0 && (
        <div className="button-row">
          <button type="button" className="btn btn-primary" onClick={onNewUpload}>
            Register another product
            <ArrowRightIcon />
          </button>
        </div>
      )}
    </section>
  );
}
