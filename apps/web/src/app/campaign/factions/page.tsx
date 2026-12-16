"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { Faction } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock from "@/components/ErrorBlock";
import { useQuery } from "@tanstack/react-query";
import { FactionCard,SearchAndType } from "./parts";

export default function FactionsPage() {
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const router = useRouter();
  usePageTracking();

  const { data: factionData = [], isPending: loading, error: queryError } = useQuery<Faction[]>({
    queryKey: ['/api/data/factions'],
    queryFn: () => authFetch('/api/data/factions').then(r => {
      if (!r.ok) throw new Error(`Failed to load factions (${r.status})`);
      return r.json();
    }),
  });

  const filtered = factionData.filter((faction) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      term === "" ||
      faction.name.toLowerCase().includes(term) ||
      (faction.description || "").toLowerCase().includes(term) ||
      (faction.goals || "").toLowerCase().includes(term) ||
      (faction.location || "").toLowerCase().includes(term);
    const matchesType = typeFilter === "" || faction.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  const uniqueTypes = [...new Set(factionData.map((f) => f.type))].sort();

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Mustering the banners&hellip;
        </div>
      </div>
    );
  }

  return (
    <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
      {(error || queryError) && <ErrorBlock error={error || queryError?.message || ''} onDismiss={() => setError("")} />}

      {/* Page header */}
      <div className="mb-5.5">
        <div className="grim-page-eyebrow">Volume the Fifth</div>
        <h1 className="grim-page-title">The Banners &amp; Factions</h1>
        <p className="grim-page-sub">{factionData.length} banner{factionData.length !== 1 ? "s" : ""} recorded; every alliance, guild, and power that moves the world.</p>
      </div>

      {/* Search + type filter */}
      <SearchAndType searchTerm={searchTerm} setSearchTerm={setSearchTerm} uniqueTypes={uniqueTypes} typeFilter={typeFilter} setTypeFilter={setTypeFilter} />

      {/* Faction card grid */}
      <section>
        <div className="flex justify-between items-baseline mb-3">
          <h2 className="grim-h-section">Of those who hold power</h2>
          <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase">
            sorted alphabetical · {sorted.length} of {factionData.length}
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="text-center py-12 px-6 text-grim-ink-4">
            <div className="font-display text-5xl text-grim-ink-3">~ no banners found ~</div>
            <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">Adjust thy search or filters</div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {sorted.map((faction) => (
              <FactionCard key={faction.id} faction={faction} router={router} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
