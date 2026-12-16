"use client";

import { useState } from "react";
import { auth } from "@/firebase/client";
import { signOut } from "firebase/auth";
import ErrorBlock, { toErrorMessage } from "@/components/ErrorBlock";

export default function SignOutButton() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    if (!auth) {
      setError("Authentication not initialized — cannot sign out.");
      return;
    }
    setBusy(true);
    try {
      await signOut(auth);
      // A full load, not router.push: it drops the cached campaign data of whoever signed out.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/auth";
    } catch (e) {
      setError(toErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div>
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
      <button
        onClick={handleSignOut}
        className="grim-btn is-ghost w-full justify-center"
        disabled={busy}
      >
        {busy ? "Signing out…" : "Sign Out"}
      </button>
    </div>
  );
}
