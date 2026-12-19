import React from "react";

const STEPS = [
  {
    number: 1,
    title: "Capture",
    text: "Upload the bill. Add the warranty document and serial number photo if available.",
  },
  {
    number: 2,
    title: "Create passport",
    text: "Gemini extracts details, you confirm flagged fields, then a QR tag is created.",
  },
  {
    number: 3,
    title: "Scan and report",
    text: "Scan the QR tag, sign in as the owner, describe or photograph the fault.",
  },
  {
    number: 4,
    title: "Assess and draft",
    text: "Show a verdict with quoted clauses, then the claim draft for you to review.",
  },
];

export default function HomeScreen({
  user,
  authReady,
  authError,
  firebaseConfigured,
  onSignIn,
  onSignOut,
  onRetrySignIn,
  onOpenUpload,
}) {
  return (
    <section className="card">
      <div className="brand-header">
        <p className="team-label">Team ClaimCraft</p>
        <h1>BillBuddy AI: Scan to Claim</h1>
        <p className="tagline">
          A Digital Warranty Passport for every product you register.
        </p>
      </div>

      <ol className="steps-list">
        {STEPS.map((step) => (
          <li key={step.number} className="step-item">
            <span className="step-number">{step.number}</span>
            <div>
              <strong>{step.title}:</strong> {step.text}
            </div>
          </li>
        ))}
      </ol>

      {!firebaseConfigured && (
        <div className="alert alert-error" role="alert">
          <p>
            Firebase web config is missing. Copy <code>.env.example</code> to{" "}
            <code>frontend/.env</code> and add your <code>VITE_FIREBASE_*</code>{" "}
            values, then restart.
          </p>
        </div>
      )}

      {authError && (
        <div className="alert alert-error" role="alert">
          <p>{authError}</p>
          <button type="button" className="btn btn-secondary" onClick={onRetrySignIn}>
            Retry sign-in
          </button>
        </div>
      )}

      <div className="auth-box">
        {!authReady ? (
          <p className="muted">Checking sign-in status...</p>
        ) : user ? (
          <>
            <p className="muted">
              Signed in as <strong>{user.displayName || user.email}</strong>
            </p>
            <div className="button-row">
              <button type="button" className="btn btn-primary" onClick={onOpenUpload}>
                Upload documents
              </button>
              <button type="button" className="btn btn-secondary" onClick={onSignOut}>
                Sign out
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={onSignIn}
            disabled={!firebaseConfigured}
          >
            Sign in with Google
          </button>
        )}
      </div>
    </section>
  );
}
