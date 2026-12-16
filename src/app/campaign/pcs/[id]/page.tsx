"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsDM } from "@/utils/role";
import { useIsAdmin } from "@/utils/adminCheck";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { PC,Faction,Deity,UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import { authFetch } from "@/utils/authFetch";
import { safeImageSrc } from "@/utils/sanitize";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import UserNotesEditor from "@/components/UserNotesEditor";
import { DeityList,Allegiances,OfThePerson,CharacterHeader,PortraitPane,PortraitModal } from "./parts";

export default function PCDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [showFullImage, setShowFullImage] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [fadeGif, setFadeGif] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDM = useIsDM();
  const isAdmin = useIsAdmin();
  const userId = useEffectiveUserId();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: allPcs = [], isPending: loading } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: async () => { const r = await authFetch("/api/data/pcs"); if (!r.ok) throw new Error("Failed to load PCs"); return r.json(); },
  });
  const { data: factionData = [] } = useQuery<Faction[]>({
    queryKey: ['/api/data/factions'],
    queryFn: async () => { const r = await authFetch("/api/data/factions"); if (!r.ok) throw new Error("Failed to load factions"); return r.json(); },
  });
  const { data: allDeitiesData = [] } = useQuery<Deity[]>({
    queryKey: ['/api/data/deities'],
    queryFn: async () => { const r = await authFetch("/api/data/deities"); if (!r.ok) throw new Error("Failed to load deities"); return r.json(); },
  });

  const pc = useMemo(() => allPcs.find((p: PC) => String(p.id) === id) ?? null, [allPcs, id]);
  const notFound = !loading && !pc;
  const deities = useMemo(() => allDeitiesData.filter(d => (d.follower_pcs ?? []).includes(id) && (!d.hidden || isAdmin || isDM)), [allDeitiesData, id, isAdmin, isDM]);

  const handleUpdateNotes = async (notes: UserNote[]) => {
    if (!pc) return;
    setError(null);
    try {
      const res = await authFetch("/api/data/pcs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pc.id, notes }),
      });
      if (!res.ok) throw new Error(await res.text());
      await queryClient.invalidateQueries({ queryKey: ['/api/data/pcs'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const selectedImage = safeImageSrc(pc?.image);
  const selectedGif = safeImageSrc(pc?.gif);

  useEffect(() => {
    if (pc && selectedGif) {
      setShowGif(false);
      setFadeGif(false);
      const timer = setTimeout(() => {
        setShowGif(true);
        setTimeout(() => setFadeGif(true), 100);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setShowGif(false);
      setFadeGif(false);
    }
  }, [pc, selectedGif]);

  const getFactionName = (factionId: string) => {
    const faction = factionData.find((f) => f.id === factionId);
    return faction ? faction.name : factionId;
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the codex&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !pc) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/pcs")}>
          ← Back to Player Characters
        </button>
        <div className="text-center py-12 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ character not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">
            No record in the codex
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Full image modal */}
      <PortraitModal showFullImage={showFullImage} selectedImage={selectedImage} setShowFullImage={setShowFullImage} pc={pc} showGif={showGif} fadeGif={fadeGif} selectedGif={selectedGif} />

      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

        {/* Back nav */}
        <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/pcs")}>
          ← Back to Player Characters
        </button>

        {/* Portrait + details layout */}
        <div className="grid gap-6 mb-6 items-start" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)" }}>

          {/* Left: Portrait image at 1:1 aspect ratio */}
          <PortraitPane selectedImage={selectedImage} pc={pc} showGif={showGif} fadeGif={fadeGif} selectedGif={selectedGif} setShowFullImage={setShowFullImage} />

          {/* Right: Character header + info sections */}
          <div className="flex flex-col gap-5">

            {/* Character header */}
            <CharacterHeader pc={pc} />

            {/* Of the Person */}
            <OfThePerson pc={pc} />

            {/* Sworn Allegiances */}
            <Allegiances pc={pc} router={router} getFactionName={getFactionName} />
          </div>
        </div>

        {/* Deity */}
        <DeityList deities={deities} isAdmin={isAdmin} isDM={isDM} />

        {/* GM Notes (DM only) */}
        {isDM && pc.gm_notes && (
          <section className="grim-tome border border-grim-arcane/55 mb-6">
            <div className="grim-tome-head">
              <h3 className="grim-tome-title text-grim-arcane">GM Notes</h3>
              <span className="grim-tome-sub text-grim-arcane">eyes only</span>
            </div>
            <div
              className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl"
              style={{ lineHeight: 1.65 }}
              dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(pc.gm_notes || "", true) }}
            />
          </section>
        )}

        {/* Party Notes */}
        <section className="grim-tome">
          <div className="grim-tome-head">
            <h3 className="grim-tome-title">Party Notes</h3>
            <span className="grim-tome-sub">field observations</span>
          </div>
          <UserNotesEditor
            notes={pc.notes || []}
            onChange={handleUpdateNotes}
            currentUser={userId}
            isAdmin={isAdmin}
          />
        </section>
      </div>
    </>
  );
}
