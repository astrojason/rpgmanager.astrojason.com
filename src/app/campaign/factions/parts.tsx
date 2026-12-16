"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { Faction } from "@/types/interfaces";
import { safeImageSrc } from "@/utils/sanitize";
import type { Dispatch,SetStateAction } from "react";

export const FACTION_CRESTS: Record<string, string> = {
  "Ship Crew": "☾",
  "Criminal Organization": "⚔",
  "Political Organization": "✶",
  "City Watch": "✠",
  "Spy Network": "◈",
  "Adventuring Guild": "⚡",
  "City Guard": "⚓",
  "Druid Circle": "❧",
  "Guild": "⚙",
};

export function getFactionCrest(type: string): string {
  return FACTION_CRESTS[type] || "⚑";
}

export function statusChipClass(status?: string): string {
  const s = (status || "").toLowerCase();
  if (s === "active") return "grim-chip is-alive";
  if (s === "destroyed" || s === "disbanded" || s === "dead") return "grim-chip is-dead";
  return "grim-chip is-unknown";
}

export function SearchAndType({ searchTerm, setSearchTerm, uniqueTypes, typeFilter, setTypeFilter }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  uniqueTypes: string[];
  typeFilter: string;
  setTypeFilter: Dispatch<SetStateAction<string>>;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-5.5 flex-wrap">
      <div className="relative flex-1 min-w-60">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Seek a banner, a cause, a seat of power…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >⚑</span>
      </div>
      {uniqueTypes.length > 1 && (
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={`bg-grim-bg-3 border border-grim-line-2 font-body text-lg py-3 px-3.5 outline-none cursor-pointer ${typeFilter ? "text-grim-ink" : "text-grim-ink-4"}`}
        >
          <option value="">All Types</option>
          {uniqueTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      )}
    </section>
  );
}

export function FactionCard({ faction, router }: {
  faction: Faction;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <div
      key={faction.id}
      onClick={() => router.push(`/campaign/factions/${faction.id}`)}
      className="grim-tome p-0 overflow-hidden cursor-pointer border border-grim-line"
      style={{ transition: "transform 0.15s ease, border-color 0.15s ease" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-gold-2)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-line)"; }}
    >
      {/* Banner image or gradient header */}
      <div className="relative h-20">
        {safeImageSrc(faction.image) ? (
          <Image
            src={safeImageSrc(faction.image)!}
            alt={faction.name}
            fill
            className="object-cover object-top"
          />
        ) : (
          <div className="w-full h-full" style={{ background: "linear-gradient(135deg, oklch(0.22 0.06 290) 0%, oklch(0.20 0.08 40) 100%)" }} />
        )}
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 30%, oklch(0.10 0.025 290 / 0.75))" }} />
        <div className="absolute top-2 left-2.5 font-display text-3xl text-grim-gold">
          {getFactionCrest(faction.type)}
        </div>
        <div className="absolute top-2 right-2">
          <span className={`${statusChipClass(faction.status)} text-xs py-0.5 px-1.5`}>
            {faction.status || "Unknown"}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="pt-2.5 px-3.5 pb-3.5">
        <div className="font-display text-2xl text-grim-gold tracking-normal" style={{ lineHeight: 1.1 }}>
          {faction.name}
        </div>
        <div className="grim-mono text-xs text-grim-ink-4 tracking-wider-3 uppercase mt-0.75">
          {faction.type}{faction.location ? ` · ${faction.location}` : ""}
        </div>
        {faction.description && (
          <div className="text-base text-grim-ink-2 mt-2 line-clamp-3" style={{ lineHeight: 1.45 }}>
            {faction.description}
          </div>
        )}
      </div>
    </div>
  );
}
