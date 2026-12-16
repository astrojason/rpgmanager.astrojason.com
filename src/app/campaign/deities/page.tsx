"use client";

import DeityFormModal from "@/components/campaign/DeityFormModal";
import { useState } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { Deity } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { DeityCard,Search } from "./parts";

export default function DeitiesPage() {
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDeity, setEditingDeity] = useState<Partial<Deity>>({});

  const router = useRouter();
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: deities = [], isPending: loading, error: queryError } = useQuery<Deity[]>({
    queryKey: ['/api/data/deities'],
    queryFn: () => authFetch('/api/data/deities').then(r => {
      if (!r.ok) throw new Error(`Failed to load deities (${r.status})`);
      return r.json();
    }),
  });

  const visible = deities.filter(d => isAdmin || !d.hidden);
  const hiddenCount = visible.filter(d => d.hidden).length;

  const filtered = visible.filter(d => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = term === "" ||
      d.name.toLowerCase().includes(term) ||
      (d.domain || "").toLowerCase().includes(term) ||
      (d.alignment || "").toLowerCase().includes(term) ||
      (d.description || "").toLowerCase().includes(term);
    const matchesHidden = !hiddenOnly || d.hidden;
    return matchesSearch && matchesHidden;
  });

  const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

  const handleAddDeity = async (data: Partial<Deity>) => {
    try {
      const res = await authFetch("/api/data/deities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await res.text());
      await queryClient.invalidateQueries({ queryKey: ['/api/data/deities'] });
      setShowAddForm(false);
      setEditingDeity({});
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const startAdding = () => {
    setEditingDeity({ name: "", pronunciation: "", domain: "", alignment: "", status: "active", description: "", image: "", hidden: false });
    setShowAddForm(true);
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the divine compendium&hellip;
        </div>
      </div>
    );
  }

  return (
    <>
      {showAddForm && isAdmin && (
        <DeityFormModal
          title="Record New Divinity"
          submitLabel="Record Divinity"
          value={editingDeity}
          onChange={setEditingDeity}
          linkEntities={deities.map(d => ({ id: String(d.id), name: d.name, type: 'deity' as const, url: `/campaign/deities/${d.id}` }))}
          error={error}
          onDismissError={() => setError(null)}
          onSubmit={() => handleAddDeity(editingDeity)}
          onClose={() => { setShowAddForm(false); setEditingDeity({}); }}
        />
      )}

      {/* DEITY LIST */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {(error || queryError) && <ErrorBlock error={error || queryError?.message || ''} onDismiss={() => setError(null)} />}

        {/* Page header */}
        <div className="flex justify-between items-end mb-5.5">
          <div>
            <div className="grim-page-eyebrow">Volume the Seventh</div>
            <h1 className="grim-page-title">The Divine Compendium</h1>
            <p className="grim-page-sub">{visible.length} {visible.length === 1 ? "divinity" : "divinities"} recorded; gods, powers, and ancient forces that shape the world.</p>
          </div>
          {isAdmin && (
            <button className="grim-btn is-ember" onClick={startAdding}>+ Record New</button>
          )}
        </div>

        {/* Search */}
        <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} isAdmin={isAdmin} setHiddenOnly={setHiddenOnly} hiddenOnly={hiddenOnly} hiddenCount={hiddenCount} />

        {/* Deity card grid */}
        <section>
          <div className="flex justify-between items-baseline mb-3">
            <h2 className="grim-h-section">Of the gods and divine powers</h2>
            <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase">
              sorted alphabetical · {sorted.length} of {visible.length}
            </div>
          </div>

          {sorted.length === 0 ? (
            <div className="text-center py-12 px-6 text-grim-ink-4">
              <div className="font-display text-5xl text-grim-ink-3">~ no divinities found ~</div>
              <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">Adjust thy search</div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {sorted.map(deity => (
                <DeityCard key={deity.id} deity={deity} router={router} isAdmin={isAdmin} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
