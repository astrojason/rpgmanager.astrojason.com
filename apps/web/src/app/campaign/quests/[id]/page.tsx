"use client";

import { useState,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useParams,useRouter } from "next/navigation";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { Quest,SessionRecap,UserNote } from "@/types/interfaces";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { normalizeQuestNotes } from "@/utils/questUtils";
import { getRecapsForQuest } from "@/utils/entityTags";
import { authFetch } from "@/utils/authFetch";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import Link from "next/link";
import { isQuestEnded } from "@/utils/questStatus";
import { getChildQuests,getParentQuest } from "@/utils/questHierarchy";
import { getTone,AddNote,Marginalia,QuestHeader } from "./parts";

export default function QuestDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const queryClient = useQueryClient();

  const { data: allQuests = [], isPending: loading } = useQuery<Quest[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => { const r = await authFetch("/api/data/quests"); if (!r.ok) throw new Error("Failed to load quests"); return r.json(); },
  });
  const { data: recapsData = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => { const r = await authFetch("/api/data/session-recaps"); if (!r.ok) throw new Error("Failed to load recaps"); return r.json(); },
  });

  const quest = useMemo(() => allQuests.find(q => String(q.id) === id) ?? null, [allQuests, id]);
  const notFound = !loading && !quest;

  const canEditNote = (note: UserNote) => !!userId && (isAdmin || userId === note.author);

  const handleAddNote = async () => {
    if (!quest || !newNoteContent.trim() || !userId) return;
    try {
      const newUserNote: UserNote = {
        id: `note-${Date.now()}`,
        content: newNoteContent.trim(),
        timestamp: new Date().toISOString(),
        author: userId,
      };
      const updatedNotes = [...normalizeQuestNotes(quest), newUserNote] as UserNote[];
      const updatedQuest = { ...quest, notes: updatedNotes };
      const res = await authFetch("/api/data/quests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: quest.id, notes: updatedNotes }),
      });
      if (!res.ok) throw new Error("Failed to save note");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setNewNoteContent("");
      setEditingNote(false);
    } catch (e) {
      setNoteError(toErrorMessage(e));
    }
  };

  const handleSaveEditNote = async (noteId: string) => {
    if (!quest || !userId) return;
    try {
      const notes = normalizeQuestNotes(quest).map(n =>
        n.id === noteId ? { ...n, content: editingNoteContent, timestamp: new Date().toISOString(), author: userId } : n
      );
      const updatedQuest = { ...quest, notes };
      const res = await authFetch("/api/data/quests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: quest.id, notes }),
      });
      if (!res.ok) throw new Error("Failed to update note");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setEditingNoteId(null);
      setEditingNoteContent("");
    } catch (e) {
      setNoteError(toErrorMessage(e));
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!quest) return;
    try {
      const notes = normalizeQuestNotes(quest).filter(n => n.id !== noteId);
      const updatedQuest = { ...quest, notes };
      const res = await authFetch("/api/data/quests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: quest.id, notes }),
      });
      if (!res.ok) throw new Error("Failed to delete note");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
    } catch (e) {
      setNoteError(toErrorMessage(e));
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the ledger&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !quest) {
    return (
      <div className="py-9 px-14">
        <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/quests")}>
          ‹ The Ledger of Errands
        </button>
        <div className="text-center py-15 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3 mb-2">~ errand not found ~</div>
        </div>
      </div>
    );
  }

  const tone = getTone(quest.status);
  const notes = normalizeQuestNotes(quest);
  const isClosed = isQuestEnded(quest.status);
  const appearances = getRecapsForQuest(recapsData, quest.id);
  const parentQuest = getParentQuest(allQuests, quest);
  const childQuests = getChildQuests(allQuests, quest.id);
  const parentLinkHidden = !!quest.parent_hidden && (isAdmin || isDM);

  return (
    <div className="py-9 px-14 pb-20 overflow-y-auto h-full">
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
      {noteError && <ErrorBlock error={noteError} onDismiss={() => setNoteError(null)} />}

      <button className="grim-btn is-ghost mb-6" onClick={() => router.push("/campaign/quests")}>
        ‹ The Ledger of Errands
      </button>

      <section className="grim-tome is-bordered p-0 overflow-hidden flex">
        <div
          className="w-1.5 shrink-0"
          style={{
            background: tone.rail,
            boxShadow: tone.glow ? `0 0 12px ${tone.rail}` : "none",
          }}
        />

        <div className="flex-1 py-7 px-8">
          <QuestHeader isClosed={isClosed} quest={quest} parentQuest={parentQuest} parentLinkHidden={parentLinkHidden} notes={notes} tone={tone} />

          {/* Sub-quests */}
          {childQuests.length > 0 && (
            <div className="mt-5.5">
              <div className="grim-label mb-2">Sub-quests</div>
              <div className="grim-stack gap-1">
                {childQuests.map(c => (
                  <Link key={c.id} href={`/campaign/quests/${c.id}`}
                    className="no-underline flex justify-between items-baseline gap-3 py-1.5 px-2.5 bg-grim-bg-overlay/50 border border-grim-line">
                    <span className="font-head text-lg text-grim-gold-2 tracking-wide">{c.name}</span>
                    <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 shrink-0">{getTone(c.status).word}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Notes / Marginalia */}
          <Marginalia notes={notes} editingNoteId={editingNoteId} editingNoteContent={editingNoteContent} setEditingNoteContent={setEditingNoteContent} setEditingNoteId={setEditingNoteId} handleSaveEditNote={handleSaveEditNote} isDM={isDM} canEditNote={canEditNote} handleDeleteNote={handleDeleteNote} />

          {/* GM Notes */}
          {(() => {
            const gmNotes = quest.gm_notes;
            if (!isDM || !gmNotes || typeof gmNotes !== "string" || gmNotes.trim() === "" || gmNotes.trim().toLowerCase() === "null") return null;
            return (
              <div className="mt-5.5">
                <div className="grim-label mb-2 text-grim-arcane">GM&apos;s Compendium</div>
                <div className="grim-flavor text-lg text-grim-ink-2 border-grim-arcane"
                  style={{ lineHeight: 1.6 }}
                  dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(gmNotes, true) }} />
              </div>
            );
          })()}

          {/* Session back-references */}
          {appearances.length > 0 && (
            <div className="mt-5.5">
              <div className="grim-label mb-2">Appeared in Sessions</div>
              <div className="grim-stack gap-1">
                {appearances.map(r => (
                  <Link key={r.id ?? r.date} href={`/campaign/recaps/${r.id ?? r.date}`}
                    className="no-underline flex justify-between items-baseline gap-3 py-1.5 px-2.5 bg-grim-bg-overlay/50 border border-grim-line">
                    <span className="font-head text-lg text-grim-gold-2 tracking-wide">{r.title}</span>
                    <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 shrink-0">{r.date}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Add Note */}
          <AddNote userId={userId} editingNote={editingNote} newNoteContent={newNoteContent} setNewNoteContent={setNewNoteContent} setEditingNote={setEditingNote} handleAddNote={handleAddNote} />
        </div>
      </section>
    </div>
  );
}
