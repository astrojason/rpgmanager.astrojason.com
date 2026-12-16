"use client";

import type { Dispatch,SetStateAction } from "react";

export const FILTERS = [
  { id: "all",       label: "All Tongues" },
  { id: "npcs",      label: "Souls" },
  { id: "locations", label: "Places" },
  { id: "factions",  label: "Banners" },
  { id: "items",     label: "Relics" },
  { id: "deities",   label: "Divinities" },
  { id: "months",    label: "Months" },
  { id: "days",      label: "Days" },
];

export function PronGrid({ items }: { items: Array<{ name: string; pronunciation?: string }> }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((item, i) => (
        <div key={i} className="py-3.5 px-4 bg-grim-bg-overlay/60 border border-grim-line flex flex-col gap-1.5">
          <div className="font-head text-xl text-grim-ink tracking-wide">{item.name}</div>
          <div className="grim-mono text-lg text-grim-ember-2 tracking-wider">
            {item.pronunciation || <span className="text-grim-ink-4">—</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PronSection({ glyph, title, items }: { glyph: string; title: string; items: Array<{ name: string; pronunciation?: string }> }) {
  return (
    <section className="grim-tome mb-5.5">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">{glyph} {title}</h3>
        <span className="grim-tome-sub">{items.length} entries</span>
      </div>
      <PronGrid items={items} />
    </section>
  );
}

export function SearchAndFilter({ searchTerm, setSearchTerm, setActiveFilter, activeFilter }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  setActiveFilter: Dispatch<SetStateAction<string>>;
  activeFilter: string;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-6">
      <div className="relative flex-1 min-w-70">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Sound out a name or place…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl pointer-events-none"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      <div className="flex gap-1 p-1 bg-grim-bg-3 border border-grim-line">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`grim-btn ${activeFilter === f.id ? "is-ember" : "is-ghost"} py-1.5 px-3.5 border ${activeFilter === f.id ? "border-grim-ember" : "border-transparent"} ${activeFilter === f.id ? "" : "bg-transparent"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </section>
  );
}
