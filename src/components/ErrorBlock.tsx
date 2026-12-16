"use client";

import { useState } from "react";
import Toast from "@/components/Toast";

interface ErrorBlockProps {
  error: string;
  onDismiss?: () => void;
}

/** A copyable error toast. It stays until it is dismissed. */
export default function ErrorBlock({ error, onDismiss }: ErrorBlockProps) {
  return <ErrorToast key={error} error={error} onDismiss={onDismiss} />;
}

function ErrorToast({ error, onDismiss }: ErrorBlockProps) {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  const [copyFailure, setCopyFailure] = useState("");

  const handleCopy = async () => {
    setCopyFailure("");
    try {
      await navigator.clipboard.writeText(error);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setCopyFailure(`Copy failed: ${e instanceof Error ? e.message : String(e)}. Select the text to copy it.`);
    }
  };

  if (dismissed) return null;

  return (
    <Toast>
    <div role="alert" className="bg-grim-error-bg border border-grim-blood-2 px-3.5 py-3">
      <div className="flex justify-between items-center mb-2">
        <span className="font-mono text-sm tracking-widest-2 uppercase text-grim-blood-2">
          Error
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="grim-btn is-ghost text-sm py-0.5 px-2"
            aria-label="Copy error"
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => (onDismiss ? onDismiss() : setDismissed(true))}
            className="grim-btn is-ghost text-sm py-0.5 px-2"
            aria-label="Dismiss error"
          >
            Dismiss ✕
          </button>
        </div>
      </div>
      <pre className="m-0 font-mono text-base text-grim-error-text whitespace-pre-wrap break-words select-all leading-normal">
        {error}
      </pre>
      {copyFailure && <p className="mt-2 mb-0 font-mono text-sm text-grim-error-text">{copyFailure}</p>}
    </div>
    </Toast>
  );
}

export function toErrorMessage(e: unknown): string {
  if (e instanceof Error) return e.stack ?? e.message;
  if (typeof e === "string") return e;
  try { return JSON.stringify(e, null, 2); } catch { return String(e); }
}
