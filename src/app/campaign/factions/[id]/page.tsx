"use client";

import { useState,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import Image from "next/image";
import { useIsDM } from "@/utils/role";
import { useIsAdmin } from "@/utils/adminCheck";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import { Faction,NPC,PC,UserNote } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { safeImageSrc } from "@/utils/sanitize";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import UserNotesEditor from "@/components/UserNotesEditor";
import { Appearances,Relationships,PlayerCharacters,Souls,Aims,Charter,Banner } from "./parts";

export default function FactionDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();
  const isDM = useIsDM();

  const [error, setError] = useState<string | null>(null);
  const [showFullImage, setShowFullImage] = useState(false);

  const isAdmin = useIsAdmin();
  const userId = useEffectiveUserId();
  const queryClient = useQueryClient();

  const { data: allFactions = [], isPending: loading } = useQuery<Faction[]>({
    queryKey: ['/api/data/factions'],
    queryFn: async () => { const r = await authFetch("/api/data/factions"); if (!r.ok) throw new Error("Failed to load factions"); return r.json(); },
  });
  const { data: allNpcs = [] } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: async () => { const r = await authFetch("/api/data/npcs"); if (!r.ok) throw new Error("Failed to load NPCs"); return r.json(); },
  });
  const { data: allPcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: async () => { const r = await authFetch("/api/data/pcs"); if (!r.ok) throw new Error("Failed to load PCs"); return r.json(); },
  });
  const { data: allRecaps = [] } = useQuery<{ id?: string; title: string; date: string; tagged_factions?: string[] }[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });
  const { data: allQuests = [] } = useQuery<{ id: string; name: string; status: string; tagged_factions?: string[] }[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => { const r = await authFetch("/api/data/quests"); if (!r.ok) throw new Error("Failed to load quests"); return r.json(); },
  });

  const faction = useMemo(() => allFactions.find(f => String(f.id) === id) ?? null, [allFactions, id]);
  const notFound = !loading && !faction;
  const members = useMemo(() => {
    if (!faction) return [];
    const m = allNpcs.filter(n => n.factions?.includes(faction.id) && (!n.hidden || isAdmin || isDM));
    m.sort((a, b) => ((a.name || a.aka || "") < (b.name || b.aka || "") ? -1 : 1));
    return m;
  }, [allNpcs, faction, isAdmin, isDM]);
  const pcs = useMemo(() => faction ? allPcs.filter(p => p.factions?.includes(faction.id)) : [], [allPcs, faction]);
  const recaps = useMemo(() => faction
    ? allRecaps.filter(r => (r.tagged_factions ?? []).includes(faction.id)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : [], [allRecaps, faction]);
  const quests = useMemo(() => faction ? allQuests.filter(q => (q.tagged_factions ?? []).includes(faction.id)) : [], [allQuests, faction]);

  const handleUpdateNotes = async (notes: UserNote[]) => {
    if (!faction) return;
    setError(null);
    try {
      const res = await authFetch("/api/data/factions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: faction.id, notes }),
      });
      if (!res.ok) throw new Error(await res.text());
      await queryClient.invalidateQueries({ queryKey: ['/api/data/factions'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the dossier&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !faction) {
    return (
      <div className="py-9 px-14">
        <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/factions")}>
          ‹ The Banners
        </button>
        <div className="text-center py-15 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3 mb-2">~ banner not found ~</div>
        </div>
      </div>
    );
  }

  const factionImage = safeImageSrc(faction.image);
  const totalMembers = members.length + pcs.length;

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full">
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

      {showFullImage && factionImage && (
        <div
          className="fixed inset-0 flex items-center justify-center cursor-pointer bg-grim-backdrop/85"
          style={{ zIndex: 1000 }}
          onClick={() => setShowFullImage(false)}
        >
          <div className="relative" style={{ maxWidth: "90vw", maxHeight: "90vh" }}>
            <Image src={factionImage} alt={faction.name} width={1200} height={800} className="object-contain" style={{ maxWidth: "90vw", maxHeight: "90vh" }} />
          </div>
        </div>
      )}

      <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/factions")}>
        ‹ The Banners
      </button>

      {/* Heraldic banner */}
      <Banner factionImage={factionImage} faction={faction} setShowFullImage={setShowFullImage} totalMembers={totalMembers} />

      {/* Two-column dossier */}
      <div className="grid grid-cols-2 gap-5 mb-6">
        <Charter faction={faction} totalMembers={totalMembers} />

        <Aims faction={faction} />
      </div>

      {/* GM Notes */}
      {isDM && faction.gm_notes && (
        <section className="grim-tome mb-6 border-grim-arcane">
          <div className="grim-tome-head">
            <h3 className="grim-tome-title text-grim-arcane">GM&apos;s Compendium</h3>
          </div>
          <div className="text-lg text-grim-ink-2" style={{ lineHeight: 1.6 }}
            dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(faction.gm_notes, true) }} />
        </section>
      )}

      {/* NPC Members */}
      <Souls members={members} isAdmin={isAdmin} isDM={isDM} />

      {/* PC Members */}
      <PlayerCharacters pcs={pcs} />

      {/* Relationships */}
      <Relationships faction={faction} />

      {/* Party Notes */}
      <section className="grim-tome mb-6">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Party Notes</h3>
          <span className="grim-tome-sub">field observations</span>
        </div>
        <UserNotesEditor
          notes={faction.notes || []}
          onChange={handleUpdateNotes}
          currentUser={userId}
          isAdmin={isAdmin}
        />
      </section>

      {/* Appearances */}
      <Appearances recaps={recaps} quests={quests} />
    </div>
  );
}
