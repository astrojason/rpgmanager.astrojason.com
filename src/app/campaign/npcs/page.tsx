"use client";

import NpcFormModal from "@/components/campaign/NpcFormModal";
import { useState } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { NPC,Faction,PC } from "@/types/interfaces";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from '@/utils/fetchJson';
import { safeImageSrc,sanitizeOptionalText } from "@/utils/sanitize";
import { toErrorMessage } from "@/components/ErrorBlock";
import { assertOk } from "@/utils/httpError";
import { PAGE_SIZE,Pagination,NpcCard,SearchAndStatus } from "./parts";

export default function NPCsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editingNPC, setEditingNPC] = useState<Partial<NPC>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const userId = useEffectiveUserId();
  const router = useRouter();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: npcData = [], isPending: loading } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: () => authFetch('/api/data/npcs').then(r => r.json()),
  });
  const { data: factionData = [] } = useQuery<Faction[]>({
    queryKey: ['/api/data/factions'],
    queryFn: () => fetchJson('/api/data/factions'),
  });
  const { data: pcData = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: () => fetchJson('/api/data/pcs'),
  });

  const visibleNPCs = npcData.filter((npc: NPC) => !npc.hidden || isDM || isAdmin);

  const isNameHidden = (npc: NPC) => Boolean(npc.nameHidden || npc.hide_name);
  const displayName = (npc: NPC) => {
    const clean = (v?: string | null) => sanitizeOptionalText(v) ?? "";
    const showRealName = !isNameHidden(npc) || isDM || isAdmin;
    return showRealName
      ? clean(npc.name) || clean(npc.aka)
      : clean(npc.display_name) || clean(npc.aka);
  };
  const hasValidImage = (src?: string | null) => Boolean(safeImageSrc(src));

  const getFactionName = (factionId: string) => {
    const faction = factionData.find((f) => f.id === factionId);
    return faction ? faction.name : factionId;
  };

  const filteredNPCs = visibleNPCs.filter((npc) => {
    const term = searchTerm.trim().toLowerCase();
    const allowRealName = !isNameHidden(npc);
    const matchesSearch =
      term === "" ||
      (allowRealName && Boolean(npc.name) && npc.name!.toLowerCase().includes(term)) ||
      (isNameHidden(npc) && Boolean(npc.display_name) && (npc.display_name as string).toLowerCase().includes(term)) ||
      (Boolean(npc.aka) && (npc.aka as string).toLowerCase().includes(term)) ||
      (Boolean(npc.race) && npc.race!.toLowerCase().includes(term)) ||
      (Boolean(npc.location) && npc.location!.toLowerCase().includes(term)) ||
      (Boolean(npc.description) && npc.description!.toLowerCase().includes(term));
    const s = (npc.status || "").toLowerCase();
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "hidden" && npc.hidden) ||
      (statusFilter === "alive" && s === "alive") ||
      (statusFilter === "unknown" && s === "unknown") ||
      (statusFilter === "deceased" && (s === "deceased" || s === "dead"));
    return matchesSearch && matchesStatus;
  });

  const sortedNPCs = [...filteredNPCs].sort((a, b) => {
    const la = displayName(a).toLowerCase() || (a.id || "").toLowerCase();
    const lb = displayName(b).toLowerCase() || (b.id || "").toLowerCase();
    return la.localeCompare(lb);
  });

  const totalPages = Math.max(1, Math.ceil(sortedNPCs.length / PAGE_SIZE));

  // Reset to the first page when the filters change (adjusting state during render, not in an effect).
  const [prevFilters, setPrevFilters] = useState({ searchTerm, statusFilter });
  if (prevFilters.searchTerm !== searchTerm || prevFilters.statusFilter !== statusFilter) {
    setPrevFilters({ searchTerm, statusFilter });
    setPage(1);
  }

  const currentPage = Math.min(page, totalPages);
  const pagedNPCs = sortedNPCs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const aliveCount = visibleNPCs.filter((n) => (n.status || "").toLowerCase() === "alive").length;
  const unknownCount = visibleNPCs.filter((n) => (n.status || "").toLowerCase() === "unknown").length;
  const deceasedCount = visibleNPCs.filter((n) => {
    const s = (n.status || "").toLowerCase();
    return s === "deceased" || s === "dead";
  }).length;
  const hiddenCount = visibleNPCs.filter((n) => n.hidden).length;

  const FILTERS = [
    { id: "all", label: "All Souls", count: visibleNPCs.length },
    { id: "alive", label: "Alive", count: aliveCount },
    { id: "unknown", label: "Unknown", count: unknownCount },
    { id: "deceased", label: "Departed", count: deceasedCount },
    ...((isAdmin || isDM) ? [{ id: "hidden", label: "Hidden", count: hiddenCount }] : []),
  ];

  const handleAddNPC = async (data: Partial<NPC>) => {
    setAddError(null);
    try {
      const response = await authFetch("/api/data/npcs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await assertOk(response, "Create NPC");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/npcs'] });
      setShowAddForm(false);
      setEditingNPC({});
    } catch (e) {
      setAddError(toErrorMessage(e));
    }
  };

  const startAdding = () => {
    setEditingNPC({ name: "", aka: "", pronunciation: "", race: "", gender: "", description: "", location: "", status: "Alive", background: "", roleplaying_notes: "", image: "", factions: [], hidden: false, nameHidden: false, notes: [] });
    setShowAddForm(true);
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the codex&hellip;
        </div>
      </div>
    );
  }

  const linkEntities = [
    ...npcData.map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id), type: 'npc' as const, url: `/campaign/npcs/${n.id}` })),
    ...pcData.map(p => ({ id: String(p.id), name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...factionData.map(f => ({ id: String(f.id), name: f.name, type: 'faction' as const, url: `/campaign/factions/${f.id}` })),
  ];

  return (
    <>
      {showAddForm && isAdmin && (
        <NpcFormModal
          title="Inscribe New Soul"
          submitLabel="Inscribe Soul"
          value={editingNPC}
          onChange={setEditingNPC}
          linkEntities={linkEntities}
          userId={userId}
          isAdmin={isAdmin}
          error={addError}
          onDismissError={() => setAddError(null)}
          onSubmit={() => handleAddNPC(editingNPC)}
          onClose={() => { setShowAddForm(false); setEditingNPC({}); }}
        />
      )}

      {/* NPC LIST */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {/* Page header */}
        <div className="flex justify-between items-end mb-5.5">
          <div>
            <div className="grim-page-eyebrow">Volume the Second</div>
            <h1 className="grim-page-title">The Bestiary of Souls</h1>
            <p className="grim-page-sub">{visibleNPCs.length} souls; every face the party has dared remember.</p>
          </div>
          {isAdmin && (
            <div className="grim-row gap-2">
              <button className="grim-btn is-ember" onClick={startAdding}>+ Inscribe New</button>
            </div>
          )}
        </div>

        {/* Search + status filters */}
        <SearchAndStatus searchTerm={searchTerm} setSearchTerm={setSearchTerm} FILTERS={FILTERS} setStatusFilter={setStatusFilter} statusFilter={statusFilter} />

        {/* Card grid */}
        <section>
          <div className="flex justify-between items-baseline mb-3">
            <h2 className="grim-h-section">Of those who walk the Bounty</h2>
            <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase">
              sorted alphabetical · {sortedNPCs.length} of {visibleNPCs.length}
            </div>
          </div>

          {sortedNPCs.length === 0 ? (
            <div className="text-center py-12 px-6 text-grim-ink-4">
              <div className="font-display text-5xl text-grim-ink-3">~ no souls found ~</div>
              <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">
                Adjust thy search or filters
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {pagedNPCs.map((npc) => (
                <NpcCard key={npc.id} npc={npc} router={router} hasValidImage={hasValidImage} displayName={displayName} isDM={isDM} isAdmin={isAdmin} isNameHidden={isNameHidden} getFactionName={getFactionName} />
              ))}
            </div>
          )}

          <Pagination totalPages={totalPages} currentPage={currentPage} setPage={setPage} />
        </section>
      </div>
    </>
  );
}
