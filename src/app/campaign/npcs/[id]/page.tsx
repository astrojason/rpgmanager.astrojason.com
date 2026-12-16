"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { NPC,Faction,Deity,UserNote,SessionRecap,PC,Item,Location } from "@/types/interfaces";
import { renderMarkdownWithLinks,AutoLinkEntity } from "@/utils/markdown";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { authFetch } from "@/utils/authFetch";
import { safeImageSrc,sanitizeOptionalText } from "@/utils/sanitize";
import { Appearances,ConnectedSouls,DevotionList,PartyNotes,MasterNotes,RoleplayingNotes,Background,StatStrip,StatusChips,NameHeading,Portrait,TopBar,PortraitLightbox,EditNpcModal } from "./parts";

export default function NPCDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [error, setError] = useState<string>("");
  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const [editingNPC, setEditingNPC] = useState<Partial<NPC>>({});
  const [showEditForm, setShowEditForm] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const [dmMode, setDmMode] = useState(false);

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: allNpcs = [], isPending: loading } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: async () => { const r = await authFetch("/api/data/npcs"); if (!r.ok) throw new Error("Failed to load NPCs"); return r.json(); },
  });
  const { data: factionData = [] } = useQuery<Faction[]>({
    queryKey: ['/api/data/factions'],
    queryFn: async () => { const r = await authFetch("/api/data/factions"); if (!r.ok) throw new Error("Failed to load factions"); return r.json(); },
  });
  const { data: allRecaps = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });
  const { data: allDeities = [] } = useQuery<Deity[]>({
    queryKey: ['/api/data/deities'],
    queryFn: async () => { const r = await authFetch("/api/data/deities"); if (!r.ok) throw new Error("Failed to load deities"); return r.json(); },
  });
  const { data: pcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: async () => { const r = await authFetch("/api/data/pcs"); if (!r.ok) throw new Error("Failed to load PCs"); return r.json(); },
  });
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ['/api/data/locations'],
    queryFn: async () => { const r = await authFetch("/api/data/locations"); if (!r.ok) throw new Error("Failed to load locations"); return r.json(); },
  });
  const { data: items = [] } = useQuery<Item[]>({
    queryKey: ['/api/data/items'],
    queryFn: async () => { const r = await authFetch("/api/data/items"); if (!r.ok) throw new Error("Failed to load items"); return r.json(); },
  });

  const npc = useMemo(() => allNpcs.find((n: NPC) => String(n.id) === id) ?? null, [allNpcs, id]);
  const notFound = !loading && !npc;
  const appearances = useMemo(() =>
    allRecaps.filter(r => (r.tagged_npcs ?? []).includes(id)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [allRecaps, id]
  );
  const deities = useMemo(() => allDeities.filter(d => (d.follower_npcs ?? []).includes(id) && (!d.hidden || dmMode)), [allDeities, id, dmMode]);

  useEffect(() => { setDmMode(isDM || isAdmin); }, [isDM, isAdmin]);

  const cleanText = (value?: string | null) => sanitizeOptionalText(value) ?? "";
  const isNameHidden = (n: NPC) => Boolean(n.nameHidden || n.hide_name);
  const displayName = (n: NPC) => {
    const showRealName = !isNameHidden(n) || dmMode;
    return showRealName
      ? cleanText(n.name) || cleanText(n.aka)
      : cleanText(n.display_name) || cleanText(n.aka);
  };
  const hasValidImage = (src?: string | null) => Boolean(safeImageSrc(src));

  const getFactionName = (factionId: string) => {
    const faction = factionData.find((f) => f.id === factionId);
    return faction ? faction.name : factionId;
  };

  const handleSaveNPC = async (data: Partial<NPC>) => {
    setError("");
    try {
      const response = await authFetch("/api/data/npcs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        let errorMsg = `Server error ${response.status}`;
        try { const body = await response.json(); if (body.error) errorMsg = body.error; }
        catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
        throw new Error(errorMsg);
      }
      await queryClient.invalidateQueries({ queryKey: ['/api/data/npcs'] });
      setShowEditForm(false);
      setEditingNPC({});
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const handleDeleteNPC = () => {
    if (!npc) return;
    setConfirmState({
      message: "Are you sure you want to delete this NPC?",
      onConfirm: async () => {
        setConfirmState(null);
        setError("");
        try {
          const response = await authFetch(`/api/data/npcs?id=${npc.id}`, { method: "DELETE" });
          if (!response.ok) {
            let errorMsg = `Server error ${response.status}`;
            try { const body = await response.json(); if (body.error) errorMsg = body.error; }
            catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
            throw new Error(errorMsg);
          }
          router.push("/campaign/npcs");
        } catch (e) {
          setError(toErrorMessage(e));
        }
      },
    });
  };

  const handleUpdateNPCNotes = async (updatedNotes: UserNote[]) => {
    if (!npc) return;
    setError("");
    try {
      const response = await authFetch("/api/data/npcs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: npc.id, notes: updatedNotes }),
      });
      if (!response.ok) {
        let errorMsg = `Server error ${response.status}`;
        try { const body = await response.json(); if (body.error) errorMsg = body.error; }
        catch (parseErr) { errorMsg += `: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`; }
        throw new Error(errorMsg);
      }
      await queryClient.invalidateQueries({ queryKey: ['/api/data/npcs'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const startEditing = () => {
    if (!npc) return;
    setEditingNPC(npc);
    setShowEditForm(true);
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

  if (notFound || !npc) {
    return (
      <div className="pt-9 px-14 pb-20">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/npcs")}>‹ Back to the Codex</button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ soul not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this soul in the codex</div>
        </div>
      </div>
    );
  }

  const selectedNpcImage = safeImageSrc(npc.image);

  const autoLinkEntities: AutoLinkEntity[] = [
    ...allNpcs.filter(n => String(n.id) !== id).map(n => ({ id: String(n.id), name: n.name || n.aka || "", aliases: n.aka ? [n.aka] : [], url: `/campaign/npcs/${n.id}`, type: 'npc' as const })),
    ...factionData.map(f => ({ id: String(f.id), name: f.name, url: `/campaign/factions/${f.id}`, type: 'faction' as const })),
    ...pcs.map(p => ({ id: String(p.id), name: p.name, url: `/campaign/pcs/${p.id}`, type: 'pc' as const })),
    ...allDeities.map(d => ({ id: String(d.id), name: d.name, url: `/campaign/deities/${d.id}`, type: 'deity' as const })),
    ...locations.map(l => ({ id: String(l.id), name: l.name, url: `/campaign/locations/${l.id}`, type: 'location' as const })),
    ...items.map(it => ({ id: String(it.id), name: it.name, url: `/campaign/items/${it.id}`, type: 'item' as const })),
  ].filter(e => e.name);

  const linkEntities = [
    ...pcs.map(p => ({ id: String(p.id), name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...factionData.map(f => ({ id: String(f.id), name: f.name, type: 'faction' as const, url: `/campaign/factions/${f.id}` })),
    ...allDeities.map(d => ({ id: String(d.id), name: d.name, type: 'deity' as const, url: `/campaign/deities/${d.id}` })),
  ];

  const linkableNpcs = allNpcs
    .filter(n => String(n.id) !== id)
    .map(n => ({ id: String(n.id), name: n.name || n.aka || n.display_name || `#${n.id}` }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

  return (
    <>
      <EditNpcModal showEditForm={showEditForm} isAdmin={isAdmin} editingNPC={editingNPC} setEditingNPC={setEditingNPC} linkEntities={linkEntities} userId={userId} error={error} setError={setError} handleSaveNPC={handleSaveNPC} setShowEditForm={setShowEditForm} linkableNpcs={linkableNpcs} />

      {/* Full image modal */}
      <PortraitLightbox showFullImage={showFullImage} setShowFullImage={setShowFullImage} selectedNpcImage={selectedNpcImage} displayName={displayName} npc={npc} />

      {/* NPC DETAIL */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {error && <ErrorBlock error={error} onDismiss={() => setError("")} />}

        {/* Top bar */}
        <TopBar router={router} displayName={displayName} npc={npc} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} startEditing={startEditing} handleDeleteNPC={handleDeleteNPC} />

        {/* Hero — portrait + name + stats */}
        <section className="grid gap-7 mb-7" style={{ gridTemplateColumns: "280px 1fr" }}>
          {/* Portrait */}
          <Portrait hasValidImage={hasValidImage} npc={npc} setShowFullImage={setShowFullImage} displayName={displayName} />

          {/* Name + info */}
          <div className="flex flex-col justify-between pt-1">
            <div>
              <div className="grim-page-eyebrow">Dossier of an Encountered Soul</div>
              <NameHeading displayName={displayName} npc={npc} isNameHidden={isNameHidden} dmMode={dmMode} />
              {!isNameHidden(npc) && npc.pronunciation && (
                <div className="font-body text-grim-ink-2 text-2xl">
                  pronounced <b className="font-head tracking-widest">{npc.pronunciation}</b>
                </div>
              )}
              {npc.aka && !isNameHidden(npc) && (
                <div className="font-body italic text-grim-ink-3 text-xl mt-0.75">
                  known as &ldquo;{npc.aka}&rdquo;
                </div>
              )}
              <StatusChips npc={npc} router={router} getFactionName={getFactionName} />
            </div>

            {/* Stat strip */}
            <StatStrip npc={npc} />
          </div>
        </section>

        {/* Description parchment block */}
        {npc.description && (
          <section className="grim-parchment mb-7">
            <div className="m-0 text-2xl text-grim-parchment-ink-2" style={{ lineHeight: 1.65 }}
              dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(npc.description, isAdmin, autoLinkEntities) }}
            />
          </section>
        )}

        {/* Two-column body */}
        <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.05fr 0.95fr" }}>

          {/* Left column */}
          <div className="grim-stack gap-5.5">
            <Background npc={npc} isAdmin={isAdmin} autoLinkEntities={autoLinkEntities} />
            <RoleplayingNotes isDM={isDM} isAdmin={isAdmin} npc={npc} autoLinkEntities={autoLinkEntities} />
            {!npc.background && (!(isDM || isAdmin) || !npc.roleplaying_notes) && (
              <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
                <div className="font-display text-4xl text-grim-ink-3">~ unwritten ~</div>
                <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No further record in the codex</div>
              </section>
            )}
          </div>

          {/* Right column */}
          <div className="grim-stack gap-5.5">
            {/* DM-only notes */}
            <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} npc={npc} />

            {/* User notes */}
            <PartyNotes npc={npc} handleUpdateNPCNotes={handleUpdateNPCNotes} userId={userId} isAdmin={isAdmin} linkEntities={linkEntities} />

            {/* Deity */}
            <DevotionList deities={deities} dmMode={dmMode} />

            {/* Linked NPCs */}
            <ConnectedSouls npc={npc} allNpcs={allNpcs} dmMode={dmMode} hasValidImage={hasValidImage} displayName={displayName} isNameHidden={isNameHidden} />

            {/* Session appearances */}
            <Appearances appearances={appearances} />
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
