"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { Item,NPC,PC,SessionRecap,UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { authFetch } from "@/utils/authFetch";
import { EntityItem,Appearances,PartyNotes,MasterNotes,AssociatedPlaces,CarriedBy,AssociatedSouls,Hero,TopBar,EditItemModal } from "./parts";

export default function ItemDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [error, setError] = useState<string>("");
  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<Item>>({});
  const [dmMode, setDmMode] = useState(false);

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: allItems = [], isPending: loading } = useQuery<Item[]>({
    queryKey: ['/api/data/items'],
    queryFn: async () => { const r = await authFetch("/api/data/items"); if (!r.ok) throw new Error("Failed to load items"); return r.json(); },
  });
  const { data: recaps = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });
  const { data: npcs = [] } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: async () => { const r = await authFetch("/api/data/npcs"); if (!r.ok) throw new Error("Failed to load NPCs"); return r.json(); },
  });
  const { data: pcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: async () => { const r = await authFetch("/api/data/pcs"); if (!r.ok) throw new Error("Failed to load PCs"); return r.json(); },
  });
  const { data: rawLocs = [] } = useQuery<{ id: string; name: string; locations?: { id: string; name: string }[] }[]>({
    queryKey: ['/api/data/locations'],
    queryFn: async () => { const r = await authFetch("/api/data/locations"); if (!r.ok) throw new Error("Failed to load locations"); return r.json(); },
  });

  const item = useMemo(() => allItems.find(it => String(it.id) === id) ?? null, [allItems, id]);
  const notFound = !loading && !item;
  const locations = useMemo(() => {
    const flat: EntityItem[] = [];
    for (const loc of rawLocs) {
      flat.push({ id: String(loc.id), name: loc.name });
      for (const sub of loc.locations ?? []) flat.push({ id: String(sub.id), name: `${loc.name} · ${sub.name}` });
    }
    return flat;
  }, [rawLocs]);

  useEffect(() => { setDmMode(isDM || isAdmin); }, [isDM, isAdmin]);

  const handleSave = async (data: Partial<Item>) => {
    setError("");
    try {
      const res = await authFetch("/api/data/items", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        let errorMsg = `Server error ${res.status}`;
        try { const body = await res.json(); if (body.error) errorMsg = body.error; }
        catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
        throw new Error(errorMsg);
      }
      await queryClient.invalidateQueries({ queryKey: ['/api/data/items'] });
      setShowEditForm(false);
      setEditingItem({});
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const handleDelete = () => {
    if (!item) return;
    setConfirmState({
      message: "Are you sure you want to delete this item?",
      onConfirm: async () => {
        setConfirmState(null);
        setError("");
        try {
          const res = await authFetch(`/api/data/items?id=${item.id}`, { method: "DELETE" });
          if (!res.ok) {
            let errorMsg = `Server error ${res.status}`;
            try { const body = await res.json(); if (body.error) errorMsg = body.error; }
            catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
            throw new Error(errorMsg);
          }
          router.push("/campaign/items");
        } catch (e) {
          setError(toErrorMessage(e));
        }
      },
    });
  };

  const handleUpdateNotes = async (notes: UserNote[]) => {
    if (!item) return;
    setError("");
    try {
      const res = await authFetch("/api/data/items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, notes }),
      });
      if (!res.ok) {
        let errorMsg = `Server error ${res.status}`;
        try { const body = await res.json(); if (body.error) errorMsg = body.error; }
        catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
        throw new Error(errorMsg);
      }
      await queryClient.invalidateQueries({ queryKey: ['/api/data/items'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const startEditing = () => {
    if (!item) return;
    setEditingItem({ ...item });
    setShowEditForm(true);
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the reliquary&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="pt-9 px-14 pb-20">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/items")}>‹ Back to the Armoury</button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ relic not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this artefact in the ledger</div>
        </div>
      </div>
    );
  }

  // Backlinks
  const linkedRecaps = recaps.filter(r => (r.tagged_items ?? []).includes(id));
  const linkedNpcs = npcs.filter(n => (item.tagged_npcs ?? []).includes(String(n.id)) && (!n.hidden || isAdmin || isDM));
  const linkedPcs = pcs.filter(p => (item.tagged_pcs ?? []).includes(String(p.id)));
  const linkedLocations = locations.filter(l => (item.tagged_locations ?? []).includes(l.id));

  const availableNpcs: EntityItem[] = npcs.map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id) }));
  const availablePcs: EntityItem[] = pcs.map(p => ({ id: String(p.id), name: p.name }));

  const linkEntities = [
    ...availableNpcs.map(n => ({ id: n.id, name: n.name, type: 'npc' as const, url: `/campaign/npcs/${n.id}` })),
    ...availablePcs.map(p => ({ id: p.id, name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...locations.map(l => ({ id: l.id, name: l.name, type: 'location' as const, url: `/campaign/locations/${l.id}` })),
  ];

  return (
    <>
      <EditItemModal showEditForm={showEditForm} isAdmin={isAdmin} editingItem={editingItem} setEditingItem={setEditingItem} linkEntities={linkEntities} error={error} setError={setError} handleSave={handleSave} setShowEditForm={setShowEditForm} availableNpcs={availableNpcs} availablePcs={availablePcs} locations={locations} />

      {/* ITEM DETAIL */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        {error && <ErrorBlock error={error} onDismiss={() => setError("")} />}

        {/* Top bar */}
        <TopBar router={router} item={item} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} startEditing={startEditing} handleDelete={handleDelete} />

        {/* Hero */}
        <Hero item={item} isAdmin={isAdmin} />

        {/* Description parchment */}
        {item.description && (
          <section className="grim-parchment mb-7">
            <div className="prose dark:prose-invert max-w-none prose-sm m-0 text-xl text-grim-parchment-ink-2" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(item.description, isAdmin) }} />
          </section>
        )}

        {/* Two-column body */}
        <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.1fr 0.9fr" }}>

          {/* Left column */}
          <div className="grim-stack gap-5.5">
            {item.properties && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Properties</h3>
                  <span className="grim-tome-sub">mechanics &amp; powers</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(item.properties, isAdmin) }} />
              </section>
            )}
            {!item.description && !item.properties && (
              <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
                <div className="font-display text-4xl text-grim-ink-3">~ unwritten ~</div>
                <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No further record in the reliquary</div>
              </section>
            )}

            {/* Associated NPCs */}
            <AssociatedSouls linkedNpcs={linkedNpcs} isAdmin={isAdmin} isDM={isDM} />

            {/* Associated PCs */}
            <CarriedBy linkedPcs={linkedPcs} />

            {/* Associated Locations */}
            <AssociatedPlaces linkedLocations={linkedLocations} />
          </div>

          {/* Right column */}
          <div className="grim-stack gap-5.5">
            {/* GM Notes */}
            <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} item={item} />

            {/* User notes */}
            <PartyNotes item={item} handleUpdateNotes={handleUpdateNotes} userId={userId} isAdmin={isAdmin} linkEntities={linkEntities} />

            {/* Session appearances */}
            <Appearances linkedRecaps={linkedRecaps} />
          </div>
        </div>
      </div>
      {confirmState && (
        <ConfirmModal
          message={confirmState.message}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </>
  );
}
