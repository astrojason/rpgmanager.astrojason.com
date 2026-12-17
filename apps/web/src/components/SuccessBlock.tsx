"use client";

import { useEffect, useState } from "react";
import Toast from "@/components/Toast";

interface SuccessBlockProps {
  message: string;
}

function SuccessToast({ message }: SuccessBlockProps) {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShown(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!shown) return null;
  return (
    <Toast>
      <div role="status" className="bg-grim-success-bg border border-grim-moss text-grim-moss px-4 py-3 font-body text-lg flex items-start justify-between gap-3">
        <span>{message}</span>
        <button type="button" className="grim-btn is-ghost text-sm py-0.5 px-2" aria-label="Dismiss" onClick={() => setShown(false)}>✕</button>
      </div>
    </Toast>
  );
}

/** A confirmation toast; each new message gets a fresh one. */
export default function SuccessBlock({ message }: SuccessBlockProps) {
  return message ? <SuccessToast key={message} message={message} /> : null;
}
