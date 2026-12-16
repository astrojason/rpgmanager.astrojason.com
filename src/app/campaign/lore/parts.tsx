"use client";

import { renderMarkdownWithLinks } from "@/utils/markdown";
import type { Dispatch,SetStateAction } from "react";

export interface LoreEntry {
  id: string;
  title: string;
  category?: string;
  content: string;
  hidden?: boolean;
  gm_notes?: string;
}

export function EntryList({ searchTerm, setSearchTerm, categories, setCategoryFilter, categoryFilter, filtered, setSelectedId, selected, entries }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  categories: string[];
  setCategoryFilter: Dispatch<SetStateAction<string>>;
  categoryFilter: string;
  filtered: LoreEntry[];
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  selected: LoreEntry;
  entries: LoreEntry[];
}) {
  return (
    <div className="grim-tome overflow-hidden" style={{ padding: 0 }}>
      <input
        type="text"
        placeholder="Search lore..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="bg-grim-bg-3 border-0 border-b border-grim-line-2 text-grim-ink font-body text-xl py-2.5 px-3.5 outline-none w-full"
      />
      {categories.length > 0 && (
        <div className="flex gap-1.5 flex-wrap p-3 border-b border-grim-line">
          {["all", ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`grim-chip cursor-pointer ${categoryFilter === c ? "is-ember" : ""}`}
            >
              {c === "all" ? "All" : c}
            </button>
          ))}
        </div>
      )}
      <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 320px)" }}>
        {filtered.map((entry) => (
          <div
            key={entry.id}
            onClick={() => setSelectedId(entry.id)}
            className={`border-b border-grim-line py-3 px-4 cursor-pointer border-l-2 ${selected?.id === entry.id ? "border-grim-ember" : "border-transparent"}`}
            style={{
              background: selected?.id === entry.id
                ? "linear-gradient(90deg, oklch(0.72 0.165 48 / 0.14), transparent)"
                : "transparent",
            }}
          >
            <div className="font-head text-lg text-grim-ink truncate">{entry.title}</div>
            {entry.category && (
              <div className="grim-mono text-sm text-grim-ink-4 truncate mt-1">{entry.category}</div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-6 text-center font-body text-lg text-grim-ink-4">
            {entries.length === 0 ? "No lore has been recorded yet." : "No lore matches your search."}
          </div>
        )}
      </div>
    </div>
  );
}

export function EntryDetail({ selected, canEdit }: {
  selected: LoreEntry;
  canEdit: boolean;
}) {
  return (
    selected ? (
      <div className="grim-tome overflow-hidden" style={{ padding: 0 }}>
        <div className="py-4 px-5 border-b border-grim-line">
          <div className="font-display text-5xl text-grim-gold" style={{ lineHeight: 1.1 }}>
            {selected.title}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap items-center">
            {selected.category && <span className="grim-chip is-ember">{selected.category}</span>}
            {selected.hidden && <span className="grim-chip">Hidden from players</span>}
          </div>
        </div>
        <div className="p-6">
          <div
            className="grim-flavor"
            dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(selected.content, true) }}
          />
          {canEdit && selected.gm_notes && (
            <div className="mt-6 pt-4 border-t border-grim-line">
              <div className="grim-label">GM Notes</div>
              <div
                className="grim-flavor"
                dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(selected.gm_notes, true) }}
              />
            </div>
          )}
        </div>
      </div>
    ) : (
      <div className="grim-tome text-center" style={{ padding: "64px 32px" }}>
        <div className="font-display text-7xl text-grim-ink-4 mb-4 leading-none">📚</div>
        <div className="font-head text-lg tracking-wider-2 uppercase text-grim-ink-3">
          Nothing to read yet
        </div>
      </div>
    )
  );
}
