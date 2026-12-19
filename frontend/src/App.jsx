import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "./firebase";
import HomeScreen from "./components/HomeScreen";
import UploadScreen from "./components/UploadScreen";
import ExtractionResult from "./components/ExtractionResult";

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authError, setAuthError] = useState("");
  const [view, setView] = useState("home"); // "home" | "upload" | "result"
  const [extractionResult, setExtractionResult] = useState(null);
  const [extractionMeta, setExtractionMeta] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setView("home");
      }
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    if (!auth || !googleProvider) return;
    setAuthError("");
    try {
      await signInWithPopup(auth, googleProvider);
      setView("upload");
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
    setView("home");
  };

  const handleExtracted = (result, meta) => {
    setExtractionResult(result);
    setExtractionMeta(meta);
    setView("result");
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="page">
      {view === "home" && (
        <HomeScreen
          user={user}
          authReady={authReady}
          authError={authError}
          firebaseConfigured={isFirebaseConfigured}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onRetrySignIn={handleSignIn}
          onOpenUpload={() => setView("upload")}
        />
      )}

      {view === "upload" && user && (
        <UploadScreen
          user={user}
          onBack={() => setView("home")}
          onExtracted={handleExtracted}
        />
      )}

      {view === "result" && user && extractionResult && (
        <ExtractionResult
          result={extractionResult}
          meta={extractionMeta}
          onUploadAnother={() => {
            setExtractionResult(null);
            setExtractionMeta(null);
            setView("upload");
          }}
          onBackHome={() => setView("home")}
        />
      )}

      <footer className="footer">
        BillBuddy AI &middot; Team ClaimCraft
      </footer>
    </main>
  );
}
