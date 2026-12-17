"use client";

import ItemFormModal from "@/components/campaign/ItemFormModal";
import { useState } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { Item } from "@/types/interfaces";
import UserNotesEditor from "@/components/UserNotesEditor";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from '@/utils/fetchJson';
import { toErrorMessage } from "@/components/ErrorBlock";
import { assertOk } from "@/utils/httpError";
import { categoryChipStyle,ItemCard,SearchAndCategory } from "./parts";

export default function ItemsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<Partial<Item>>({});

  const router = useRouter();
  const isAdmin = useIsAdmin();
  const userId = useEffectiveUserId();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: items = [], isPending: loading } = useQuery<Item[]>({
    queryKey: ['/api/data/items'],
    queryFn: () => fetchJson('/api/data/items'),
  });

  const visibleItems = items.filter(it => isAdmin || !it.hidden);
  const hiddenCount = visibleItems.filter(it => it.hidden).length;

  const filteredItems = visibleItems.filter(it => {
    const term = searchTerm.trim().toLowerCase();
    const matchSearch = term === "" ||
      it.name.toLowerCase().includes(term) ||
      (it.type_tag ?? "").toLowerCase().includes(term) ||
      (it.description ?? "").toLowerCase().includes(term) ||
      (it.category ?? "").toLowerCase().includes(term);
    const matchCategory = categoryFilter === "all" || it.category === categoryFilter;
    const matchHidden = !hiddenOnly || it.hidden;
    return matchSearch && matchCategory && matchHidden;
  });

  const sortedItems = [...filteredItems].sort((a, b) => a.name.localeCompare(b.name));

  const handleAddItem = async (data: Partial<Item>) => {
    setAddError(null);
    try {
      const res = await authFetch("/api/data/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await assertOk(res, "Create item");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/items'] });
      setShowAddForm(false);
      setEditingItem({});
    } catch (e) {
      setAddError(toErrorMessage(e));
    }
  };

  const startAdding = () => {
    setEditingItem({ name: "", category: "Magic Item", pronunciation: "", type_tag: "", description: "", properties: "", image: "", hidden: false, notes: [] });
    setShowAddForm(true);
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the armoury&hellip;
        </div>
      </div>
    );
  }

  const itemLinks = items.map(it => ({ id: String(it.id), name: it.name, type: 'item' as const, url: `/campaign/items/${it.id}` }));

  return (
    <>
      {showAddForm && isAdmin && (
        <ItemFormModal
          title="Catalogue New Relic"
          submitLabel="Catalogue Relic"
          value={editingItem}
          onChange={setEditingItem}
          linkEntities={itemLinks}
          error={addError}
          onDismissError={() => setAddError(null)}
          onSubmit={() => handleAddItem(editingItem)}
          onClose={() => { setShowAddForm(false); setEditingItem({}); }}
        >
          <div>
            <UserNotesEditor notes={editingItem.notes || []} onChange={notes => setEditingItem({ ...editingItem, notes })} currentUser={userId} isAdmin={isAdmin} className="mt-2" linkEntities={itemLinks} />
          </div>
        </ItemFormModal>
      )}

      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {/* Page header */}
        <div className="flex justify-between items-end mb-5.5">
          <div>
            <div className="grim-page-eyebrow">Volume the Sixth</div>
            <h1 className="grim-page-title">The Armoury &amp; Reliquary</h1>
            <p className="grim-page-sub">{visibleItems.length} relic{visibleItems.length !== 1 ? "s" : ""} catalogued; every blade, shard, and secret the party carries.</p>
          </div>
          {isAdmin && (
            <button className="grim-btn is-ember" onClick={startAdding}>+ Catalogue New</button>
          )}
        </div>

        {/* Search + category filters */}
        <SearchAndCategory searchTerm={searchTerm} setSearchTerm={setSearchTerm} setCategoryFilter={setCategoryFilter} categoryFilter={categoryFilter} isAdmin={isAdmin} setHiddenOnly={setHiddenOnly} hiddenOnly={hiddenOnly} hiddenCount={hiddenCount} />

        {/* Item grid */}
        <section>
          <div className="flex justify-between items-baseline mb-3">
            <h2 className="grim-h-section">Of what was found and taken</h2>
            <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase">
              {sortedItems.length} of {visibleItems.length} shown
            </div>
          </div>

          {sortedItems.length === 0 ? (
            <div className="text-center py-12 px-6 text-grim-ink-4">
              <div className="font-display text-5xl text-grim-ink-3">~ the vaults are empty ~</div>
              <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">Adjust thy search or filters</div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {sortedItems.map(item => {
                const chip = categoryChipStyle(item.category);
                return (
                <ItemCard key={item.id} item={item} router={router} isAdmin={isAdmin} chip={chip} />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
