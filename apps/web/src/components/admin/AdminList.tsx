"use client";

import type { CSSProperties, HTMLAttributes, MouseEvent, ReactNode } from "react";

interface AdminListProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  /** Heading above the rows, usually the number shown. */
  count?: string;
  emptyText: string;
  isEmpty: boolean;
  children: ReactNode;
}

export function AdminList({ search, onSearch, placeholder, count, emptyText, isEmpty, children }: AdminListProps) {
  return (
    <div className="grim-tome overflow-hidden" style={{ padding: 0 }}>
      <div className="border-b border-grim-line">
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full bg-grim-bg-3 border-0 text-grim-ink font-body text-xl py-2.5 px-3.5 outline-none"
        />
      </div>
      {count && (
        <div className="pt-2 px-3.5 pb-1.5 border-b border-grim-line grim-mono text-sm tracking-wider-4 text-grim-ink-4 uppercase">
          {count}
        </div>
      )}
      <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 280px)" }}>
        {isEmpty ? <div className="py-8 px-4 text-center font-body text-lg text-grim-ink-4">{emptyText}</div> : children}
      </div>
    </div>
  );
}

type AdminRowProps = HTMLAttributes<HTMLDivElement> & {
  selected: boolean;
  onSelect: () => void;
  actions: ReactNode;
  indent?: CSSProperties["paddingLeft"];
  [data: `data-${string}`]: string | undefined;
};

export function AdminRow({ selected, onSelect, actions, indent, children, ...rest }: AdminRowProps) {
  return (
    <div
      {...rest}
      onClick={onSelect}
      className={`border-b border-grim-line border-l-2 py-3 px-4 cursor-pointer flex items-center justify-between gap-2 odd:bg-gray-500/10 hover:bg-gray-500/20 transition-colors ${selected ? "border-l-grim-ember" : "border-l-transparent"}`}
      style={{
        paddingLeft: indent,
        background: selected ? "linear-gradient(90deg, oklch(0.72 0.165 48 / 0.14), transparent)" : undefined,
      }}
    >
      <div className="flex-1 min-w-0">{children}</div>
      <div className="flex gap-1 shrink-0">{actions}</div>
    </div>
  );
}

export function RowTitle({ selected, children }: { selected: boolean; children: ReactNode }) {
  return <div className={`font-head text-lg truncate ${selected ? "text-grim-ember-2" : "text-grim-ink-2"}`}>{children}</div>;
}

export function RowMeta({ children }: { children: ReactNode }) {
  return <div className="grim-mono text-sm text-grim-ink-4 truncate mt-0.5">{children}</div>;
}

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const only = (action: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    action();
  };
  return (
    <>
      <button type="button" onClick={only(onEdit)} className="grim-btn is-ghost py-0.5 px-2 text-sm" title="Edit">✎</button>
      <button type="button" onClick={only(onDelete)} className="grim-btn is-blood py-0.5 px-2 text-sm" title="Delete">✕</button>
    </>
  );
}
