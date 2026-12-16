"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@/utils/authFetch";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import ErrorBlock from "@/components/ErrorBlock";
import { LoreEntry,EntryDetail,EntryList } from "./parts";

export default function LorePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const canEdit = isAdmin || isDM;

  const { data: entries = [], isPending: loading, error: queryError } = useQuery<LoreEntry[]>({
    queryKey: ["/api/data/lore"],
    queryFn: async () => {
      const res = await authFetch("/api/data/lore");
      if (!res.ok) throw new Error(`Failed to load lore (${res.status}): ${await res.text()}`);
      return res.json();
    },
  });

  const categories = Array.from(
    new Set(entries.map((e) => e.category).filter(Boolean) as string[])
  ).sort();

  const term = searchTerm.trim().toLowerCase();
  const filtered = entries
    .filter((e) => {
      const matchSearch = !term || e.title.toLowerCase().includes(term) || e.content.toLowerCase().includes(term);
      const matchCat = categoryFilter === "all" || (e.category ?? "").toLowerCase() === categoryFilter.toLowerCase();
      return matchSearch && matchCat;
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  const selected = entries.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="pt-9 px-12 pb-20">
      <header className="flex items-end justify-between gap-6 mb-7">
        <div>
          <div className="grim-page-eyebrow">The Archive &middot; Lore</div>
          <h1 className="grim-page-title">Lore</h1>
          <p className="grim-page-sub">The history, legends, and world-building of the setting.</p>
        </div>
        {canEdit && (
          <Link href="/admin/data/lore" className="grim-btn is-ghost shrink-0 no-underline">
            Manage Lore
          </Link>
        )}
      </header>

      {queryError && <ErrorBlock error={queryError.message} />}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="grim-flame" />
          <span className="ml-3 font-body text-grim-ink-3 text-lg">Loading Lore...</span>
        </div>
      ) : (
        <div className="grid gap-6" style={{ gridTemplateColumns: "300px 1fr" }}>
          <EntryList searchTerm={searchTerm} setSearchTerm={setSearchTerm} categories={categories} setCategoryFilter={setCategoryFilter} categoryFilter={categoryFilter} filtered={filtered} setSelectedId={setSelectedId} selected={selected} entries={entries} />

          <div>
            <EntryDetail selected={selected} canEdit={canEdit} />
          </div>
        </div>
      )}
    </div>
  );
}
