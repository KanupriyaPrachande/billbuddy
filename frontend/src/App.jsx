import React, { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "./firebase";
import HomeScreen from "./components/HomeScreen";
import UploadScreen from "./components/UploadScreen";
import ExtractionResult from "./components/ExtractionResult";
import MyPassportsScreen from "./components/MyPassportsScreen";
import PassportPage from "./components/PassportPage";

function BillBuddyLogo() {
  return (
    <svg
      className="logo-mark"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bb-mark-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0A8A94" />
          <stop offset="1" stopColor="#12A9A0" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="11" fill="url(#bb-mark-grad)" />
      <path
        d="M18 7.5L10.5 10.6v6.2c0 5.1 3.2 9.7 7.5 11.7 4.3-2 7.5-6.6 7.5-11.7v-6.2L18 7.5Z"
        fill="rgba(255,255,255,0.22)"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14.7 17.8l2.2 2.2 4.5-4.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="27.5" cy="8.5" r="3" fill="#E5700A" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

function parseRoute(pathname) {
  const passportMatch = pathname.match(/^\/p\/([^/]+)\/?$/);
  if (passportMatch) {
    return { view: "passport", passportId: decodeURIComponent(passportMatch[1]) };
  }
  if (pathname === "/passports") return { view: "passports", passportId: null };
  if (pathname === "/upload") return { view: "upload", passportId: null };
  if (pathname === "/review") return { view: "result", passportId: null };
  return { view: "home", passportId: null };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authError, setAuthError] = useState("");
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [extractionResult, setExtractionResult] = useState(null);
  const [extractionMeta, setExtractionMeta] = useState(null);
  const [saveNotice, setSaveNotice] = useState(null);

  const navigate = useCallback((path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        const current = parseRoute(window.location.pathname);
        if (current.view !== "passport" && current.view !== "home") {
          window.history.replaceState({}, "", "/");
          setRoute({ view: "home", passportId: null });
        }
      }
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    if (!auth || !googleProvider) return;
    setAuthError("");
    const current = parseRoute(window.location.pathname);
    try {
      await signInWithPopup(auth, googleProvider);
      if (current.view === "passport") {
        setRoute(current);
      } else {
        navigate("/upload");
      }
    } catch (err) {
      if (err && err.code === "auth/popup-closed-by-user") {
        setAuthError("Sign-in window was closed before completing. Please retry.");
      } else {
        setAuthError("Could not sign in with Google. Please try again.");
      }
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    setAuthError("");
    await signOut(auth);
    setExtractionResult(null);
    setExtractionMeta(null);
    setSaveNotice(null);
    navigate("/");
  };

  const handleExtracted = (result, meta) => {
    setExtractionResult(result);
    setExtractionMeta(meta);
    navigate("/review");
  };

  const handlePassportSaved = ({ passportId, duplicateSerial, skippedFiles }) => {
    setExtractionResult(null);
    setExtractionMeta(null);
    setSaveNotice({ duplicateSerial, skippedFiles });
    navigate(`/p/${encodeURIComponent(passportId)}`);
  };

  const userDisplay = user ? user.displayName || user.email || "User" : "";
  const userInitial = userDisplay ? userDisplay.charAt(0).toUpperCase() : "U";

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="topbar-inner">
          <button
            type="button"
            className="topbar-brand"
            onClick={() => navigate("/")}
            aria-label="BillBuddy AI home"
          >
            <BillBuddyLogo />
            <span>
              BillBuddy <span className="brand-ai">AI</span>
            </span>
          </button>

          <div className="topbar-right">
            {user ? (
              <>
                <button
                  type="button"
                  className="topbar-link"
                  onClick={() => navigate("/passports")}
                >
                  My passports
                </button>
                <div className="topbar-user">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="avatar"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="avatar-fallback" aria-hidden="true">
                      {userInitial}
                    </span>
                  )}
                  <span className="topbar-name">{userDisplay}</span>
                  <button
                    type="button"
                    className="topbar-btn"
                    onClick={handleSignOut}
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="topbar-btn"
                onClick={handleSignIn}
                disabled={!isFirebaseConfigured}
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="page">
        {route.view === "home" && (
          <HomeScreen
            user={user}
            authReady={authReady}
            authError={authError}
            firebaseConfigured={isFirebaseConfigured}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onRetrySignIn={handleSignIn}
            onOpenUpload={() => navigate("/upload")}
            onOpenPassports={() => navigate("/passports")}
          />
        )}

        {route.view === "upload" && user && (
          <UploadScreen
            user={user}
            onBack={() => navigate("/")}
            onExtracted={handleExtracted}
          />
        )}

        {route.view === "result" && user && extractionResult && (
          <ExtractionResult
            user={user}
            result={extractionResult}
            meta={extractionMeta}
            onUploadAnother={() => {
              setExtractionResult(null);
              setExtractionMeta(null);
              navigate("/upload");
            }}
            onBackHome={() => navigate("/")}
            onPassportSaved={handlePassportSaved}
          />
        )}

        {route.view === "result" && user && !extractionResult && (
          <section className="card narrow-container">
            <p className="muted">Upload a bill first to review extracted details.</p>
            <div className="button-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate("/upload")}
              >
                Upload documents
              </button>
            </div>
          </section>
        )}

        {route.view === "passports" && user && (
          <MyPassportsScreen
            user={user}
            onOpenPassport={(id) => {
              setSaveNotice(null);
              navigate(`/p/${encodeURIComponent(id)}`);
            }}
            onNewUpload={() => navigate("/upload")}
            onBackHome={() => navigate("/")}
          />
        )}

        {route.view === "passport" && route.passportId && (
          <PassportPage
            passportId={route.passportId}
            user={user}
            authReady={authReady}
            firebaseConfigured={isFirebaseConfigured}
            onSignIn={handleSignIn}
            onBackToPassports={() => navigate("/passports")}
            onBackHome={() => navigate("/")}
            saveNotice={saveNotice}
            onClearSaveNotice={() => setSaveNotice(null)}
          />
        )}
      </main>

      <footer className="footer no-print">BillBuddy AI</footer>
    </div>
  );
}
