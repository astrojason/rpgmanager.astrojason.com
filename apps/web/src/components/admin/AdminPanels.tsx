"use client";

import type { ReactNode } from "react";

export function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="grim-tome text-center" style={{ padding: "60px 40px" }}>
      <div className="font-display text-6xl text-grim-ink-4 mb-4 leading-none">{icon}</div>
      <h3 className="font-head text-xl tracking-widest uppercase text-grim-ink-2 mb-2">{title}</h3>
      <p className="font-body text-lg text-grim-ink-4 max-w-80 mx-auto">{text}</p>
    </div>
  );
}

interface FormPanelProps {
  title: string;
  submitLabel: string;
  isSaving?: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  /** Extra button beside Cancel and submit, e.g. Delete while editing. */
  extraAction?: ReactNode;
  children: ReactNode;
}

/** A create/edit form with Cancel and save both at the top and the bottom. */
export function FormPanel({ title, submitLabel, isSaving, onSubmit, onCancel, extraAction, children }: FormPanelProps) {
  const label = isSaving ? "Saving…" : submitLabel;
  return (
    <div className="grim-tome overflow-hidden" style={{ padding: 0 }}>
      <div className="grim-tome-head" style={{ padding: "16px 24px" }}>
        <div className="grim-tome-title">{title}</div>
        <div className="flex gap-2 shrink-0">
          <button type="button" onClick={onCancel} className="grim-btn is-ghost">✕ Cancel</button>
          <button type="button" onClick={onSubmit} className="grim-btn is-ember" disabled={isSaving}>✓ {label}</button>
        </div>
      </div>
      <form className="py-6 px-7" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {children}
        <div className="flex justify-end gap-2.5 mt-5">
          {extraAction}
          <button type="button" className="grim-btn is-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="grim-btn is-ember" disabled={isSaving}>{label}</button>
        </div>
      </form>
    </div>
  );
}

interface DetailPanelProps {
  title: ReactNode;
  meta?: ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Extra header buttons (e.g. Merge), or a read-only badge in place of Edit/Delete. */
  actions?: ReactNode;
  children?: ReactNode;
}

export function DetailPanel({ title, meta, onEdit, onDelete, actions, children }: DetailPanelProps) {
  return (
    <div className="grim-tome overflow-hidden" style={{ padding: 0 }}>
      <div className="py-4 px-6 border-b border-grim-line flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-5xl text-grim-gold m-0 leading-tight">{title}</h2>
          {meta && <div className="flex gap-2 mt-2 flex-wrap items-center">{meta}</div>}
        </div>
        <div className="flex gap-2 shrink-0 pt-1">
          {onEdit && <button type="button" onClick={onEdit} className="grim-btn is-ghost">Edit</button>}
          {actions}
          {onDelete && <button type="button" onClick={onDelete} className="grim-btn is-blood">Delete</button>}
        </div>
      </div>
      <div className="py-6 px-7">{children}</div>
    </div>
  );
}
