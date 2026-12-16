"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import Image from "next/image";
import { Deity,NPC,PC,UserNote,SessionRecap,Quest } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { authFetch } from "@/utils/authFetch";
import { safeImageSrc } from "@/utils/sanitize";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { PartyNotes,MasterNotes,Appearances,Followers,StatStrip,NameHeading,TopBar,EditDeityModal } from "./parts";

export default function DeityDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingDeity, setEditingDeity] = useState<Partial<Deity>>({});
  const [dmMode, setDmMode] = useState(false);

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: allDeities = [], isPending: loading } = useQuery<Deity[]>({
    queryKey: ['/api/data/deities'],
    queryFn: async () => { const r = await authFetch("/api/data/deities"); if (!r.ok) throw new Error("Failed to load deities"); return r.json(); },
  });
  const { data: recaps = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });
  const { data: quests = [] } = useQuery<Quest[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => { const r = await authFetch("/api/data/quests"); if (!r.ok) throw new Error("Failed to load quests"); return r.json(); },
  });
  const { data: npcs = [] } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: async () => { const r = await authFetch("/api/data/npcs"); if (!r.ok) throw new Error("Failed to load NPCs"); return r.json(); },
  });
  const { data: pcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: async () => { const r = await authFetch("/api/data/pcs"); if (!r.ok) throw new Error("Failed to load PCs"); return r.json(); },
  });

  const deity = useMemo(() => allDeities.find(d => String(d.id) === id) ?? null, [allDeities, id]);
  const notFound = !loading && !deity;

  useEffect(() => { setDmMode(isDM || isAdmin); }, [isDM, isAdmin]);

  const handleSave = async (data: Partial<Deity>) => {
    setError(null);
    try {
      const res = await authFetch("/api/data/deities", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await res.text());
      await queryClient.invalidateQueries({ queryKey: ['/api/data/deities'] });
      setShowEditForm(false);
      setEditingDeity({});
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const handleDelete = () => {
    if (!deity) return;
    setConfirmState({
      message: "Are you sure you want to delete this deity?",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await authFetch(`/api/data/deities?id=${deity.id}`, { method: "DELETE" });
          if (!res.ok) throw new Error(await res.text());
          router.push("/campaign/deities");
        } catch (e) {
          setError(toErrorMessage(e));
        }
      },
    });
  };

  const handleUpdateNotes = async (notes: UserNote[]) => {
    if (!deity) return;
    setError(null);
    try {
      const res = await authFetch("/api/data/deities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deity.id, notes }),
      });
      if (res.ok) await queryClient.invalidateQueries({ queryKey: ['/api/data/deities'] });
      else throw new Error(await res.text());
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const startEditing = () => {
    if (!deity) return;
    setEditingDeity({ ...deity });
    setShowEditForm(true);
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

  if (notFound || !deity) {
    return (
      <div className="pt-9 px-14 pb-20">
        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/deities")}>‹ Back to the Pantheon</button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ divinity not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this power in the compendium</div>
        </div>
      </div>
    );
  }

  const linkedRecaps = recaps
    .filter(r => (r.tagged_deities ?? []).includes(id))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const linkedQuests = quests.filter(q => (q.tagged_deities ?? []).includes(id));

  const deityImage = safeImageSrc(deity.image);

  const linkEntities = [
    ...npcs.map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id), type: 'npc' as const, url: `/campaign/npcs/${n.id}` })),
    ...pcs.map(p => ({ id: String(p.id), name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...quests.map(q => ({ id: String(q.id), name: q.name, type: 'quest' as const, url: `/campaign/quests/${q.id}` })),
  ];

  return (
    <>
      <EditDeityModal showEditForm={showEditForm} isAdmin={isAdmin} editingDeity={editingDeity} setEditingDeity={setEditingDeity} linkEntities={linkEntities} error={error} setError={setError} handleSave={handleSave} setShowEditForm={setShowEditForm} npcs={npcs} pcs={pcs} />

      {/* DEITY DETAIL */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

        {/* Top bar */}
        <TopBar router={router} deity={deity} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} startEditing={startEditing} handleDelete={handleDelete} />

        {/* Hero */}
        <section className="grid gap-7 mb-7" style={{ gridTemplateColumns: "200px 1fr" }}>
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="w-40 h-40 rounded-full overflow-hidden border-2 border-grim-gold-2 relative bg-grim-bg-3 shrink-0">
              {deityImage ? (
                <Image src={deityImage} alt={deity.name} fill className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-7xl text-grim-gold-2 opacity-60">✦</div>
              )}
            </div>
          </div>

          {/* Name + info */}
          <div className="flex flex-col justify-between pt-1">
            <NameHeading deity={deity} isAdmin={isAdmin} />

            {/* Stat strip */}
            <StatStrip deity={deity} />
          </div>
        </section>

        {/* Description parchment */}
        {deity.description && (
          <section className="grim-parchment mb-7">
            <div className="prose dark:prose-invert max-w-none prose-sm m-0 text-xl text-grim-parchment-ink-2" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.description, isAdmin) }} />
          </section>
        )}

        {/* Two-column body */}
        <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.05fr 0.95fr" }}>

          {/* Left column: content + appearances */}
          <div className="grim-stack gap-5.5">
            {deity.lore && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Lore</h3>
                  <span className="grim-tome-sub">history &amp; legend</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.lore, isAdmin) }} />
              </section>
            )}
            {deity.tenets && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Tenets</h3>
                  <span className="grim-tome-sub">the sacred laws</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.tenets, isAdmin) }} />
              </section>
            )}
            <Followers npcs={npcs} deity={deity} pcs={pcs} />
            <Appearances linkedRecaps={linkedRecaps} linkedQuests={linkedQuests} deity={deity} />
          </div>

          {/* Right column: church, garments, GM notes, user notes */}
          <div className="grim-stack gap-5.5">
            {deity.church && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Church</h3>
                  <span className="grim-tome-sub">clergy &amp; organisation</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.church, isAdmin) }} />
              </section>
            )}
            {deity.garments && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Garments</h3>
                  <span className="grim-tome-sub">vestments &amp; regalia</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.garments, isAdmin) }} />
              </section>
            )}
            <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} deity={deity} />

            <PartyNotes deity={deity} handleUpdateNotes={handleUpdateNotes} userId={userId} isAdmin={isAdmin} linkEntities={linkEntities} />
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
