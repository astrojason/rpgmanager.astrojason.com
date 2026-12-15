"use client";

import { useState } from "react";
import ErrorBlock, { toErrorMessage } from "@/components/ErrorBlock";

export interface FormDialogField {
  name: string;
  label: string;
  multiline?: boolean;
  placeholder?: string;
}

interface FormDialogProps {
  title: string;
  fields: FormDialogField[];
  initialValues?: Record<string, string>;
  submitLabel?: string;
  /** Runs on submit. The dialog stays open, shows progress, and shows the full error if it rejects. */
  onSubmit: (values: Record<string, string>) => Promise<void>;
  onCancel: () => void;
}

const INPUT_CLASS = "w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2 px-3 outline-none";

/** In-app replacement for window.prompt: one or more text fields, busy state, inline error. */
export default function FormDialog({ title, fields, initialValues = {}, submitLabel = "Save", onSubmit, onCancel }: FormDialogProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map(f => [f.name, initialValues[f.name] ?? ""]))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(toErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="grim-modal-backdrop" onClick={busy ? undefined : onCancel}>
      <form
        className="grim-modal relative"
        onClick={e => e.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className="grim-h-section">{title}</h2>
        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
        <div className="flex flex-col gap-4 mb-6">
          {fields.map(f => (
            <label key={f.name} className="flex flex-col gap-1.5">
              <span className="grim-label">{f.label}</span>
              {f.multiline ? (
                <textarea
                  className={`${INPUT_CLASS} min-h-28`}
                  value={values[f.name]}
                  placeholder={f.placeholder}
                  disabled={busy}
                  onChange={e => setValues(v => ({ ...v, [f.name]: e.target.value }))}
                />
              ) : (
                <input
                  className={INPUT_CLASS}
                  value={values[f.name]}
                  placeholder={f.placeholder}
                  disabled={busy}
                  onChange={e => setValues(v => ({ ...v, [f.name]: e.target.value }))}
                />
              )}
            </label>
          ))}
        </div>
        <div className="grim-modal-actions">
          <button type="button" className="grim-btn is-ghost" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" className="grim-btn" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        </div>
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40" aria-hidden="true">
            <span className="grim-flame" />
          </div>
        )}
      </form>
    </div>
  );
}
