"use client";

import { useRouter } from "next/navigation";
import { Item } from "@/types/interfaces";
import type { CSSProperties,Dispatch,SetStateAction } from "react";

export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "Magic Item", label: "Magic" },
  { id: "Artifact", label: "Artifacts" },
  { id: "Stolen Journal", label: "Journals" },
  { id: "Weapon", label: "Weapons" },
  { id: "Armor", label: "Armor" },
  { id: "Consumable", label: "Consumables" },
  { id: "Other", label: "Other" },
];

export function categoryChipStyle(category: string): { className: string; style?: React.CSSProperties } {
  const c = (category || "").toLowerCase();
  if (c.includes("magic")) return { className: "bg-grim-arcane-2/18 border border-grim-arcane-2/45 text-grim-arcane" };
  if (c.includes("artifact")) return { className: "bg-grim-ember/14 border border-grim-ember/45 text-grim-ember-2" };
  if (c.includes("journal")) return { className: "bg-grim-moss/14 border border-grim-moss/45 text-grim-moss" };
  return { className: "text-grim-gold", style: { background: "oklch(0.72 0.12 78 / 0.12)", border: "1px solid oklch(0.72 0.12 78 / 0.35)" } };
}

export function SearchAndCategory({ searchTerm, setSearchTerm, setCategoryFilter, categoryFilter, isAdmin, setHiddenOnly, hiddenOnly, hiddenCount }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  setCategoryFilter: Dispatch<SetStateAction<string>>;
  categoryFilter: string;
  isAdmin: boolean;
  setHiddenOnly: Dispatch<SetStateAction<boolean>>;
  hiddenOnly: boolean;
  hiddenCount: number;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-5.5 flex-wrap">
      <div className="relative flex-1 min-w-60">
        <input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Seek a relic, a power, a name…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >⚔</span>
      </div>
      <div className="flex gap-1 p-1 bg-grim-bg-3 border border-grim-line overflow-hidden flex-wrap">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setCategoryFilter(cat.id)}
            className={`grim-btn ${categoryFilter === cat.id ? "is-ember" : "is-ghost"} py-1.5 px-3 border ${categoryFilter === cat.id ? "border-grim-ember" : "border-transparent"} ${categoryFilter === cat.id ? "" : "bg-transparent"}`}
          >
            {cat.label}
          </button>
        ))}
      </div>
      {isAdmin && (
        <button
          onClick={() => setHiddenOnly(v => !v)}
          className={`grim-btn ${hiddenOnly ? "is-blood" : "is-ghost"} py-1.5 px-3 border ${hiddenOnly ? "border-grim-blood-2" : "border-grim-line"} ${hiddenOnly ? "" : "bg-transparent"}`}
        >
          Hidden Only
          <span className="grim-mono text-sm opacity-70 ml-1.5">{hiddenCount}</span>
        </button>
      )}
    </section>
  );
}

export function ItemCard({ item, router, isAdmin, chip }: {
  item: Item;
  router: ReturnType<typeof useRouter>;
  isAdmin: boolean;
  chip: { className: string; style?: CSSProperties | undefined; };
}) {
  return (
    <div
      key={item.id}
      onClick={() => router.push(`/campaign/items/${item.id}`)}
      className="grim-tome py-4 px-4.5 cursor-pointer border border-grim-line relative"
      style={{ transition: "transform 0.15s ease, border-color 0.15s ease" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-gold-2)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-line)"; }}
    >
      {item.hidden && isAdmin && (
        <span className="grim-mono absolute top-2 right-2.5 text-xs tracking-wider-3 text-grim-blood-2 uppercase">hidden</span>
      )}
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`grim-chip text-xs py-0.5 px-1.75 ${chip.className}`} style={chip.style}>
          {item.category || "Item"}
        </span>
      </div>
      <div className="font-display text-3xl text-grim-gold leading-none tracking-normal">
        {item.name}
      </div>
      {item.pronunciation && (
        <div className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 mt-0.5">
          ({item.pronunciation})
        </div>
      )}
      {item.type_tag && (
        <div className="font-body italic text-base text-grim-ink-3 mt-1">
          {item.type_tag}
        </div>
      )}
      {item.description && (
        <div className="text-base text-grim-ink-2 mt-2 line-clamp-3" style={{ lineHeight: 1.45 }}>
          {item.description}
        </div>
      )}
    </div>
  );
}
