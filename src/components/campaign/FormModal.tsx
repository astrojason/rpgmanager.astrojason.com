"use client";

import { useState, type ReactNode } from "react";
import ErrorBlock from "@/components/ErrorBlock";

interface FormModalProps {
  title: string;
  submitLabel: string;
  error?: string | null;
  onDismissError: () => void;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}

/** The campaign pages' add/edit dialog. The submit button is disabled while the save runs. */
export default function FormModal({ title, submitLabel, error, onDismissError, onSubmit, onClose, children }: FormModalProps) {
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-grim-backdrop/75" onClick={onClose}>
      <div className="bg-grim-bg-2 border border-grim-line-2 max-w-160 w-full overflow-y-auto m-4 p-8" style={{ maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
        <h2 className="font-head text-2xl text-grim-gold tracking-wider-2 uppercase mt-0 mx-0 mb-6">{title}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-4">
          {children}
          {error && <ErrorBlock error={error} onDismiss={onDismissError} />}
          <div className="flex justify-end gap-2.5 pt-2 border-t border-grim-line">
            <button type="button" className="grim-btn is-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="grim-btn is-ember" disabled={saving}>
              {saving ? <><span className="grim-flame w-2 h-2" /> Saving…</> : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
