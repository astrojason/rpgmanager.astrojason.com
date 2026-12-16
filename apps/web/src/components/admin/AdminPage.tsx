"use client";

import type { ReactNode } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import ErrorBlock from "@/components/ErrorBlock";
import SuccessBlock from "@/components/SuccessBlock";

export function AdminLoading({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-20 px-12">
      <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
        <span className="grim-flame" />
        {label}
      </div>
    </div>
  );
}

/** The AdminPage props a useCrudResource page always passes through. */
export function crudPageProps(
  crud: {
    error: string;
    setError: (error: string) => void;
    queryError: Error | null;
    success: string;
    confirmState: { message: string; onConfirm: () => void | Promise<void> } | null;
    closeConfirm: () => void;
  },
  ...otherErrors: string[]
) {
  return {
    errors: [crud.error, crud.queryError?.message, ...otherErrors],
    onDismissError: () => crud.setError(""),
    success: crud.success,
    confirmState: crud.confirmState,
    onCancelConfirm: crud.closeConfirm,
  };
}

interface AdminPageProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  actions: ReactNode;
  /** Every current failure; empty strings and undefined are ignored. */
  errors: Array<string | undefined>;
  onDismissError: () => void;
  success: string;
  confirmState: { message: string; onConfirm: () => void | Promise<void> } | null;
  onCancelConfirm: () => void;
  /** Shown between the messages and the two columns. */
  banner?: ReactNode;
  listWidth?: number;
  list: ReactNode;
  children: ReactNode;
}

/** The shared admin data layout: masthead, messages, a list column, a detail column and the confirm dialog. */
export default function AdminPage(props: AdminPageProps) {
  const error = props.errors.find(Boolean);
  return (
    <div className="pt-9 px-12 pb-20">
      <header className="flex items-end justify-between gap-6 mb-7">
        <div>
          <div className="grim-page-eyebrow">{props.eyebrow}</div>
          <h1 className="grim-page-title">{props.title}</h1>
          <p className="grim-page-sub">{props.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">{props.actions}</div>
      </header>

      {error && <ErrorBlock error={error} onDismiss={props.onDismissError} />}
      <SuccessBlock message={props.success} />
      {props.banner}

      <div className="grid gap-6" style={{ gridTemplateColumns: `${props.listWidth ?? 280}px 1fr` }}>
        <div>{props.list}</div>
        <div>{props.children}</div>
      </div>

      {props.confirmState && (
        <ConfirmModal
          message={props.confirmState.message}
          onConfirm={props.confirmState.onConfirm}
          onCancel={props.onCancelConfirm}
        />
      )}
    </div>
  );
}
