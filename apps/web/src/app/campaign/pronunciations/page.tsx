"use client";

import { useState } from "react";
import { PronSection,SearchAndFilter } from "./parts";
import { filterSections, usePronunciations } from "./usePronunciations";

export default function PronunciationsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const { loading, sections } = usePronunciations();

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the appendix&hellip;
        </div>
      </div>
    );
  }

  const shown = filterSections(sections, activeFilter, searchTerm);
  const totalResults = shown.reduce((total, section) => total + section.items.length, 0);

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full">

      {/* Page header */}
      <div className="flex justify-between items-end mb-5.5">
        <div>
          <div className="grim-page-eyebrow">The Appendix of Tongues</div>
          <h1 className="grim-page-title">How It Is Said</h1>
          <p className="grim-page-sub">A scrivener&apos;s guide to the names, places, and banners of the Bounty — that no DM stumble mid-sentence.</p>
        </div>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2 text-right uppercase">
          {totalResults} pronunciations
        </div>
      </div>

      {/* Search + filter bar */}
      <SearchAndFilter searchTerm={searchTerm} setSearchTerm={setSearchTerm} setActiveFilter={setActiveFilter} activeFilter={activeFilter} />

      {/* Sections */}
      {shown.map((section) => (
        <PronSection key={section.filter} glyph={section.glyph} title={section.title} items={section.items} />
      ))}

      {/* Empty state */}
      {totalResults === 0 && (
        <div className="text-center py-15 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3 mb-2">~ no tongues found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mb-4.5">
            Adjust your search or filter
          </div>
          <button
            className="grim-btn is-ghost py-2 px-5"
            onClick={() => { setSearchTerm(""); setActiveFilter("all"); }}
          >
            Show All Pronunciations
          </button>
        </div>
      )}
    </div>
  );
}
