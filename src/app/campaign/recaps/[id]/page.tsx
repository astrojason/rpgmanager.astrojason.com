"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { auth } from "@/firebase/client";
import { onAuthStateChanged, User } from "firebase/auth";
import UserNotesEditor from "@/components/UserNotesEditor";
import { useRecapEntities, type Recap } from "@/components/campaign/recapEntities";
import { RecapTaggedChips, RecapTagPicker } from "@/components/campaign/RecapTags";
import { UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import MarkdownEditor from "@/components/MarkdownEditor";
import { useIsAdmin } from "@/utils/adminCheck";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock, { toErrorMessage } from "@/components/ErrorBlock";
import Link from "next/link";
import { adjacentRecaps } from "@/utils/recapNav";
import { sessionNumberFor } from "@/utils/sessionNumber";

export default function RecapDetailPage() {
  const params = useParams();
  const urlId = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [editing, setEditing] = useState(false);
  const [editingRecap, setEditingRecap] = useState<Partial<Recap>>({});

  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, u => setUser(u));
    return () => unsub();
  }, []);

  const { data: allRecaps = [], isPending: loading } = useQuery<Recap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });
  const entities = useRecapEntities(isAdmin);

  const recap = useMemo(() =>
    allRecaps.find(r => (r.id ?? r.date) === urlId || r.id === urlId || r.date === urlId) ?? null,
    [allRecaps, urlId]
  );
  const notFound = !loading && !recap;
  const sessionNo = useMemo(() => {
    if (!recap) return null;
    return sessionNumberFor(recap, allRecaps);
  }, [allRecaps, recap]);
  const { prev: prevRecap, next: nextRecap } = useMemo(
    () => (recap?.id ? adjacentRecaps(allRecaps, recap.id) : { prev: null, next: null }),
    [allRecaps, recap]
  );
  const canEdit = (r: Recap) => {
    const uid = user?.uid;
    return !!uid && (isAdmin || (r.author && r.author === uid));
  };

  const handleSaveEdit = async () => {
    if (!recap) return;
    setIsSaving(true);
    setError(null);
    try {
      const res = await authFetch("/api/data/session-recaps", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingRecap),
      });
      if (!res.ok) throw new Error("Failed to save recap");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/session-recaps'] });
      setEditing(false);
      setEditingRecap({});
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateNotes = async (updatedNotes: UserNote[]) => {
    if (!recap) return;
    setError(null);
    try {
      const res = await authFetch("/api/data/session-recaps", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: recap.id, notes: updatedNotes }),
      });
      if (!res.ok) throw new Error("Failed to update notes");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/session-recaps'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the chronicle&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !recap) {
    return (
      <div className="py-9 px-14">
        <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/recaps")}>
          ‹ Chronicle of Sessions
        </button>
        <div className="text-center py-15 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3 mb-2">~ session not found ~</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full">
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

      <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/recaps")}>
        ‹ Chronicle of Sessions
      </button>

      <article className="grim-tome is-bordered">
        <div className="flex justify-between items-start gap-4 mb-3.5 pb-3.5 border-b border-grim-line">
          <div className="min-w-0 flex-1">
            <div className="grim-mono text-sm tracking-widest-2 text-grim-ember-2 uppercase">
              {sessionNo ? `Session ${sessionNo} · ` : ""}{recap.date}
            </div>
            {editing ? (
              <input
                type="text"
                value={editingRecap.title as string}
                onChange={e => setEditingRecap({ ...editingRecap, title: e.target.value })}
                className="mt-1 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-4xl py-1.5 px-3 outline-none w-full"
              />
            ) : (
              <h1 className="font-display text-5xl text-grim-gold mt-1 mx-0 mb-0" style={{ lineHeight: 1.05 }}>
                {recap.title}
              </h1>
            )}
          </div>
          {canEdit(recap) && (
            <div className="flex gap-2 shrink-0">
              {editing ? (
                <>
                  <button onClick={() => { setEditing(false); setEditingRecap({}); setError(null); }} className="grim-btn is-ghost py-1.5 px-3 text-sm">Cancel</button>
                  <button onClick={handleSaveEdit} className="grim-btn is-ember py-1.5 px-3 text-sm" disabled={isSaving}>
                    {isSaving ? <><span className="grim-flame w-1.75 h-1.75" /> Saving…</> : "Save"}
                  </button>
                </>
              ) : (
                <button onClick={() => { setEditing(true); setEditingRecap({ ...recap }); }} className="grim-btn is-ghost">Edit</button>
              )}
            </div>
          )}
        </div>

        {editing ? (
          <>
            <MarkdownEditor value={(editingRecap.recap as string) || ""} onChange={v => setEditingRecap({ ...editingRecap, recap: v })} rows={12} label="Recap" linkEntities={entities.linkEntities} />
            {isAdmin && (
              <div className="mt-4">
                <RecapTagPicker value={editingRecap} onChange={setEditingRecap} entities={entities} />
              </div>
            )}
          </>
        ) : (
          <div className="grim-chronicle" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(recap.recap, isAdmin, entities.autoLinks) }} />
        )}

        <RecapTaggedChips recap={recap} entities={entities} isAdmin={isAdmin} />

        <div className="grim-rule" />
        <div>
          <div className="grim-label mb-2.5">Marginalia</div>
          <UserNotesEditor
            notes={recap.notes || []}
            onChange={handleUpdateNotes}
            currentUser={user}
            isAdmin={isAdmin}
            linkEntities={entities.linkEntities}
          />
        </div>

        {(prevRecap || nextRecap) && !editing && (
          <nav aria-label="Session navigation" className="flex justify-between gap-4 mt-8 pt-4 border-t border-grim-line">
            {prevRecap ? (
              <Link href={`/campaign/recaps/${prevRecap.id}`} className="no-underline text-inherit min-w-0">
                <div className="grim-label">← Previous session</div>
                <div className="font-head text-lg text-grim-gold-2 tracking-wide truncate">{prevRecap.title}</div>
              </Link>
            ) : <span />}
            {nextRecap ? (
              <Link href={`/campaign/recaps/${nextRecap.id}`} className="no-underline text-inherit text-right min-w-0">
                <div className="grim-label">Next session →</div>
                <div className="font-head text-lg text-grim-gold-2 tracking-wide truncate">{nextRecap.title}</div>
              </Link>
            ) : <span />}
          </nav>
        )}
      </article>
    </div>
  );
}
