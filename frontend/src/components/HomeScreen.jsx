import React from "react";

function GoogleLogo() {
  return (
    <svg className="btn-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.18 7.18 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.92.46 3.74 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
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

/* Original inline SVG hero illustration */
function HeroIllustration() {
  return (
    <svg
      className="hero-svg"
      viewBox="0 0 460 390"
      fill="none"
      role="img"
      aria-label="Illustration of a phone scanning a receipt into a digital warranty passport with a QR tag and days left indicator"
    >
      <defs>
        <filter id="softShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#052F45" floodOpacity="0.12" />
        </filter>
        <linearGradient id="tealGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0A8A94" />
          <stop offset="100%" stopColor="#14B8B0" />
        </linearGradient>
        <linearGradient id="scanGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A8A94" stopOpacity="0" />
          <stop offset="100%" stopColor="#0A8A94" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* Soft backdrop circles */}
      <circle cx="230" cy="195" r="158" fill="#E3F4F5" opacity="0.72" />
      <circle cx="322" cy="112" r="68" fill="#FFF1E3" opacity="0.82" />

      {/* Phone mockup */}
      <g filter="url(#softShadow)">
        <rect x="132" y="42" width="176" height="304" rx="28" fill="#FFFFFF" stroke="#052F45" strokeWidth="3.5" />
        <rect x="142" y="54" width="156" height="280" rx="20" fill="#F3FAFB" />
        {/* Speaker notch */}
        <rect x="196" y="62" width="48" height="5" rx="2.5" fill="#C9DDE1" />

        {/* Receipt inside phone */}
        <path
          d="M162 94 h116 v168 l-10-7 -10 7 -10-7 -10 7 -10-7 -10 7 -10-7 -10 7 -10-7 -10 7 -16-7 Z"
          fill="#FFFFFF"
          stroke="#E3EEF0"
          strokeWidth="2"
        />
        <rect x="176" y="112" width="52" height="8" rx="4" fill="#052F45" opacity="0.82" />
        <rect x="176" y="128" width="84" height="5" rx="2.5" fill="#C9DDE1" />
        <rect x="176" y="144" width="70" height="5" rx="2.5" fill="#D9E7EA" />
        <rect x="176" y="160" width="88" height="5" rx="2.5" fill="#D9E7EA" />
        <rect x="176" y="176" width="56" height="5" rx="2.5" fill="#E3EEF0" />
        <line x1="176" y1="196" x2="264" y2="196" stroke="#E3EEF0" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="176" y="208" width="44" height="7" rx="3.5" fill="#0A8A94" opacity="0.85" />
        <rect x="230" y="208" width="34" height="7" rx="3.5" fill="#E5700A" opacity="0.85" />
        <rect x="176" y="226" width="76" height="5" rx="2.5" fill="#C9DDE1" />

        {/* Animated teal scan beam */}
        <g className="scan-beam">
          <rect x="152" y="96" width="136" height="32" fill="url(#scanGlow)" />
          <line x1="150" y1="128" x2="290" y2="128" stroke="#0A8A94" strokeWidth="3.5" strokeLinecap="round" />
        </g>

        {/* Bottom home bar */}
        <rect x="192" y="316" width="56" height="5" rx="2.5" fill="#C9DDE1" />
      </g>

      {/* Floating warranty passport card */}
      <g className="float-slow" filter="url(#softShadow)">
        <rect x="26" y="138" width="150" height="92" rx="18" fill="#FFFFFF" stroke="#E3EEF0" strokeWidth="1.5" />
        <rect x="26" y="138" width="150" height="28" rx="18" fill="url(#tealGrad)" />
        <rect x="26" y="152" width="150" height="14" fill="url(#tealGrad)" />
        <circle cx="48" cy="152" r="8" fill="rgba(255,255,255,0.28)" />
        <path d="M44.5 152l2.3 2.3 4.4-4.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="64" y="148" width="70" height="7" rx="3.5" fill="#FFFFFF" opacity="0.92" />
        <rect x="40" y="182" width="96" height="8" rx="4" fill="#052F45" opacity="0.86" />
        <rect x="40" y="198" width="68" height="6" rx="3" fill="#7C909B" opacity="0.55" />
        <rect x="40" y="212" width="44" height="6" rx="3" fill="#0A8A94" opacity="0.7" />
      </g>

      {/* Floating Days Left chip (green) */}
      <g className="float-slow-alt" filter="url(#softShadow)">
        <rect x="278" y="88" width="144" height="46" rx="23" fill="#E8F7EE" stroke="#138A4B" strokeWidth="1.8" />
        <circle cx="302" cy="111" r="10" fill="#138A4B" />
        <path d="M297.5 111l3 3 5.5-5.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="320" y="116" fill="#0F6B3A" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontSize="14" fontWeight="800">
          Days left: 342
        </text>
      </g>

      {/* Floating QR tile */}
      <g className="float-slow" filter="url(#softShadow)">
        <rect x="296" y="220" width="98" height="98" rx="20" fill="#FFFFFF" stroke="#E3EEF0" strokeWidth="1.5" />
        <rect x="312" y="236" width="24" height="24" rx="4" fill="none" stroke="#052F45" strokeWidth="3.5" />
        <rect x="320" y="244" width="8" height="8" rx="1.5" fill="#0A8A94" />
        <rect x="354" y="236" width="24" height="24" rx="4" fill="none" stroke="#052F45" strokeWidth="3.5" />
        <rect x="362" y="244" width="8" height="8" rx="1.5" fill="#052F45" />
        <rect x="312" y="278" width="24" height="24" rx="4" fill="none" stroke="#052F45" strokeWidth="3.5" />
        <rect x="320" y="286" width="8" height="8" rx="1.5" fill="#052F45" />
        <rect x="354" y="278" width="10" height="10" rx="2" fill="#0A8A94" />
        <rect x="368" y="278" width="10" height="10" rx="2" fill="#E5700A" />
        <rect x="354" y="292" width="10" height="10" rx="2" fill="#052F45" />
        <rect x="368" y="292" width="10" height="10" rx="2" fill="#0A8A94" />
      </g>

      {/* Small orange sparkle */}
      <g className="float-spark">
        <path
          d="M108 74 L112 88 L126 92 L112 96 L108 110 L104 96 L90 92 L104 88 Z"
          fill="#E5700A"
        />
        <circle cx="404" cy="186" r="6" fill="#E5700A" opacity="0.85" />
        <circle cx="84" cy="284" r="5" fill="#0A8A94" opacity="0.65" />
      </g>
    </svg>
  );
}

/* Four original step illustrations */
function Step1Illustration() {
  return (
    <svg className="step-illus" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <rect x="14" y="6" width="28" height="38" rx="6" fill="#FFFFFF" stroke="#0A8A94" strokeWidth="2.2" />
      <rect x="20" y="14" width="16" height="3.5" rx="1.75" fill="#052F45" />
      <rect x="20" y="22" width="12" height="3" rx="1.5" fill="#7C909B" opacity="0.6" />
      <rect x="20" y="29" width="16" height="3" rx="1.5" fill="#0A8A94" opacity="0.55" />
      <circle cx="45" cy="34" r="11" fill="#0A8A94" />
      <path d="M45 39V29M41 33l4-4 4 4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Step2Illustration() {
  return (
    <svg className="step-illus" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <rect x="8" y="9" width="48" height="34" rx="8" fill="#FFFFFF" stroke="#E5700A" strokeWidth="2.2" />
      <rect x="8" y="9" width="48" height="10" rx="8" fill="#E5700A" />
      <rect x="8" y="14" width="48" height="5" fill="#E5700A" />
      <rect x="15" y="25" width="16" height="3.5" rx="1.75" fill="#052F45" />
      <rect x="15" y="32" width="12" height="3" rx="1.5" fill="#7C909B" opacity="0.6" />
      <rect x="37" y="23" width="13" height="13" rx="2.5" stroke="#052F45" strokeWidth="1.8" />
      <rect x="40" y="26" width="3" height="3" fill="#E5700A" />
      <rect x="44" y="30" width="3" height="3" fill="#052F45" />
    </svg>
  );
}

function Step3Illustration() {
  return (
    <svg className="step-illus" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <rect x="18" y="5" width="24" height="42" rx="6" fill="#FFFFFF" stroke="#052F45" strokeWidth="2.2" />
      <rect x="23" y="13" width="14" height="14" rx="2" stroke="#7A0F1E" strokeWidth="1.8" />
      <rect x="26" y="16" width="3.5" height="3.5" fill="#7A0F1E" />
      <rect x="31" y="21" width="3.5" height="3.5" fill="#052F45" />
      <line x1="21" y1="20" x2="39" y2="20" stroke="#7A0F1E" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="47" cy="34" r="10" fill="#7A0F1E" />
      <path d="M47 29v5.5M47 38.5h.01" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Step4Illustration() {
  return (
    <svg className="step-illus" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <rect x="11" y="7" width="34" height="38" rx="7" fill="#FFFFFF" stroke="#138A4B" strokeWidth="2.2" />
      <text x="17" y="25" fill="#138A4B" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="18" fontWeight="800">“</text>
      <rect x="26" y="18" width="13" height="3" rx="1.5" fill="#052F45" />
      <rect x="18" y="27" width="21" height="3" rx="1.5" fill="#7C909B" opacity="0.65" />
      <rect x="18" y="34" width="16" height="3" rx="1.5" fill="#7C909B" opacity="0.45" />
      <circle cx="46" cy="35" r="11" fill="#138A4B" />
      <path d="m41.5 35 3 3 6-6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEPS = [
  {
    number: 1,
    tintClass: "step-tint-1",
    title: "Capture",
    text: "Upload the bill. Add the warranty document and serial number photo if available.",
    Illus: Step1Illustration,
  },
  {
    number: 2,
    tintClass: "step-tint-2",
    title: "Create passport",
    text: "Gemini extracts details, you confirm flagged fields, then a QR tag is created.",
    Illus: Step2Illustration,
  },
  {
    number: 3,
    tintClass: "step-tint-3",
    title: "Scan and report",
    text: "Scan the QR tag, sign in as the owner, describe or photograph the fault.",
    Illus: Step3Illustration,
  },
  {
    number: 4,
    tintClass: "step-tint-4",
    title: "Assess and draft",
    text: "Show a verdict with quoted clauses, then the claim draft for you to review.",
    Illus: Step4Illustration,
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
  onOpenPassports,
}) {
  return (
    <>
      <section className="hero-grid">
        <div className="hero-copy">
          <h1>
            Scan the bill.{" "}
            <span className="gradient-text">Keep the warranty.</span>
          </h1>
          <p className="hero-tagline">
            A Digital Warranty Passport for every product you register.
          </p>
          <p className="hero-subline">
            No seller partnership. No app installation.
          </p>

          <div className="hero-auth-alerts">
            {!firebaseConfigured && (
              <div className="alert alert-error" role="alert">
                <AlertCircleIcon />
                <div className="alert-body">
                  <p>
                    Firebase web config is missing. Copy <code>.env.example</code> to{" "}
                    <code>frontend/.env</code> and add your <code>VITE_FIREBASE_*</code>{" "}
                    values, then restart.
                  </p>
                </div>
              </div>
            )}

            {authError && (
              <div className="alert alert-error" role="alert">
                <AlertCircleIcon />
                <div className="alert-body">
                  <p>{authError}</p>
                  <button type="button" className="btn btn-secondary" onClick={onRetrySignIn}>
                    Retry sign-in
                  </button>
                </div>
              </div>
            )}
          </div>

          {!authReady ? (
            <p className="muted">Checking sign-in status...</p>
          ) : user ? (
            <>
              <p className="signed-in-banner">
                Signed in as <strong>{user.displayName || user.email}</strong>
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary" onClick={onOpenUpload}>
                  Upload documents
                  <ArrowRightIcon />
                </button>
                <button type="button" className="btn btn-secondary" onClick={onOpenPassports}>
                  My passports
                </button>
                <button type="button" className="link-btn" onClick={onSignOut}>
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-google"
                onClick={onSignIn}
                disabled={!firebaseConfigured}
              >
                <GoogleLogo />
                Sign in with Google
              </button>
              <a href="#how-it-works" className="link-btn">
                How it works
                <ArrowRightIcon />
              </a>
            </div>
          )}
        </div>

        <div className="hero-visual">
          <HeroIllustration />
        </div>
      </section>

      <div className="trust-strip" aria-label="Trust highlights">
        <span className="trust-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9Z" />
          </svg>
          Gemini reads your bill
        </span>
        <span className="trust-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Your data stays private
        </span>
        <span className="trust-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          You approve every result
        </span>
      </div>

      <section id="how-it-works" className="stepper-section" aria-labelledby="how-it-works-heading">
        <div className="stepper-head">
          <span className="mono-label">Simple 4-step flow</span>
          <h2 id="how-it-works-heading">How it works</h2>
        </div>
        <ol className="stepper">
          {STEPS.map(({ number, tintClass, title, text, Illus }) => (
            <li key={number} className="stepper-item">
              <span className="step-circle" aria-hidden="true">
                {number}
              </span>
              <div className={`step-card ${tintClass}`}>
                <Illus />
                <p className="step-title">{title}</p>
                <p className="step-text">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
