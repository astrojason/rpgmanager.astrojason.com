"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { renderMarkdown,renderMarkdownWithLinks } from "@/utils/markdown";
import { findLocationById,stripExteriorLabel } from "@/utils/locations";
import { Location,SessionRecap,UserNote } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { MasterNotes,PartyNotes,Appearances,Districts,Detail,Hero,TopBar } from "./parts";

export default function LocationDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [dmMode, setDmMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const userId = useEffectiveUserId();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: allLocations = [], isPending: loading } = useQuery<Location[]>({
    queryKey: ['/api/data/locations'],
    queryFn: async () => { const r = await authFetch("/api/data/locations"); if (!r.ok) throw new Error("Failed to load locations"); return r.json(); },
  });
  const { data: allRecaps = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });

  const location = useMemo(() => findLocationById(allLocations, id), [allLocations, id]);

  const notFound = !loading && !location;
  const appearances = useMemo(() =>
    allRecaps.filter(r => (r.tagged_locations ?? []).includes(id)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [allRecaps, id]
  );

  useEffect(() => { setDmMode(isDM || isAdmin); }, [isDM, isAdmin]);

  const handleUpdateNotes = async (notes: UserNote[]) => {
    if (!location) return;
    setError(null);
    try {
      const res = await authFetch("/api/data/locations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: location.id, notes }),
      });
      if (!res.ok) throw new Error(await res.text());
      await queryClient.invalidateQueries({ queryKey: ['/api/data/locations'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const parseMarkdown = useMemo(
    () => (markdown: string) => renderMarkdownWithLinks(markdown, isAdmin),
    [isAdmin]
  );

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

  if (notFound || !location) {
    return (
      <div className="pt-9 px-14 pb-20">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/locations")}>
          ‹ Back to the Map
        </button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this place in the codex</div>
        </div>
      </div>
    );
  }

  const subLocations = location.locations ?? [];
  const teaser = stripExteriorLabel(location.teaser);

  return (
    <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

      {/* Top bar */}
      <TopBar router={router} location={location} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} />

      {/* Hero — image plate with title overlay */}
      <Hero location={location} teaser={teaser} />

      {/* In-character description */}
      {teaser && (
        <section className="grim-parchment mb-7">
          <div
            className="grim-card-md text-2xl text-grim-parchment-ink-2"
            style={{ lineHeight: 1.65 }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(teaser) }}
          />
        </section>
      )}

      {/* Two-column body */}
      <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.05fr 0.95fr" }}>

        {/* LEFT — main detail content + sub-locations */}
        <div className="grim-stack gap-5.5">
          <Detail location={location} parseMarkdown={parseMarkdown} />

          {/* Sub-locations as districts grid */}
          <Districts subLocations={subLocations} router={router} />
        </div>

        {/* RIGHT — appearances + DM marginalia */}
        <div className="grim-stack gap-5.5">
          <Appearances appearances={appearances} />

            {/* Party Notes */}
          <PartyNotes location={location} handleUpdateNotes={handleUpdateNotes} userId={userId} isAdmin={isAdmin} />

        <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} location={location} parseMarkdown={parseMarkdown} />
        </div>
      </div>
    </div>
  );
}
