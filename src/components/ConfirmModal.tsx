"use client";

import { useState } from "react";
import ErrorBlock from "@/components/ErrorBlock";

interface ConfirmModalProps {
  message: string;
  /** Return a promise to keep the dialog busy until the work is done; close the dialog from there. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmModal({ message, onConfirm, onCancel }: ConfirmModalProps) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const confirm = async () => {
    const work = onConfirm();
    if (!work) return;
    setBusy(true);
    setFailure("");
    try {
      await work;
    } catch (e) {
      setBusy(false);
      setFailure(e instanceof Error ? e.message : String(e));
    }
  };

  const cancel = () => { if (!busy) onCancel(); };

  return (
    <div className="grim-modal-backdrop" onClick={cancel}>
      <div className="grim-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-busy={busy}>
        <p className="grim-modal-message">{message}</p>
        {failure && <ErrorBlock error={failure} onDismiss={() => setFailure("")} />}
        <div className="grim-modal-actions">
          <button className="grim-btn is-ghost" onClick={cancel} disabled={busy}>Cancel</button>
          <button className="grim-btn is-blood" onClick={confirm} disabled={busy}>
            {busy ? <><span className="grim-flame inline-block" /> Working…</> : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
