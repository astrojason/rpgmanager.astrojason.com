"use client";

import { useState,useEffect,useRef } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffectiveUserId } from '@/lib/useEffectiveUserId';
import { Quest,SessionRecap,UserNote } from "@/types/interfaces";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { normalizeQuestNotes } from '@/utils/questUtils';
import { authFetch } from "@/utils/authFetch";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { assertOk } from "@/utils/httpError";
import { isQuestEnded } from "@/utils/questStatus";
import { orderQuestsByHierarchy } from "@/utils/questHierarchy";
import { getTone,QuestCard,NewQuestForm,SearchAndFilter } from "./parts";

export default function QuestsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const userId = useEffectiveUserId();
  const queryClient = useQueryClient();
  const { data: questsData = [], isPending: loading } = useQuery<Quest[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => {
      const res = await authFetch('/api/data/quests');
      if (!res.ok) throw new Error('Failed to load quests');
      return res.json();
    },
  });
  const { data: recapsData = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => {
      const res = await authFetch('/api/data/session-recaps');
      if (!res.ok) throw new Error('Failed to load recaps');
      return res.json();
    },
  });

  const [activeFilter, setActiveFilter] = useState("active");
  const [activeQuest, setActiveQuest] = useState<string | null>(null);
  const questRefs = useRef<Record<string, HTMLElement | null>>({});
  const registerQuest = (key: string, el: HTMLElement | null) => { questRefs.current[key] = el; };
  const searchParams = useSearchParams();
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();

  // Quest creation state
  const [isCreating, setIsCreating] = useState(false);
  const [newQuestName, setNewQuestName] = useState("");
  const [newQuestStatus, setNewQuestStatus] = useState("active");
  const [createError, setCreateError] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  useEffect(() => {
    const questId = searchParams.get("quest");
    if (questId && questsData.length > 0) {
      const quest = questsData.find(q => q.id === questId);
      if (quest) {
        // If the quest is not visible under the current filter, switch to "all"
        const visible =
          activeFilter === "all" || quest.status === activeFilter;
        if (!visible) setActiveFilter("all");
      }
      setActiveQuest(questId);
      setTimeout(() => {
        questRefs.current[questId]?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questsData, searchParams]);

  const filteredQuests = questsData.filter((quest) => {
    const matchesSearch =
      !searchTerm.trim() ||
      quest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      normalizeQuestNotes(quest).some((note) =>
        note.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    const matchesFilter =
      activeFilter === "all" || quest.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const countFor = (filterId: string) => {
    if (filterId === "all") return questsData.length;
    return questsData.filter(q => q.status === filterId).length;
  };

  const handleCreateQuest = async () => {
    if (!newQuestName.trim()) {
      setCreateError("An errand must have a name.");
      return;
    }
    setCreateError("");
    try {
      const payload = { id: `quest-${Date.now()}`, name: newQuestName.trim(), status: newQuestStatus, notes: [] };
      const response = await authFetch('/api/data/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await assertOk(response, 'Create quest');
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setIsCreating(false);
      setNewQuestName("");
      setNewQuestStatus("active");
    } catch (error) {
      setCreateError(toErrorMessage(error));
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewQuestName("");
    setNewQuestStatus("active");
    setCreateError("");
  };

  const handleAddNote = async (questId: string) => {
    if (!questId || !newNoteContent.trim() || !userId) return;
    try {
      const quest = questsData.find(q => q.id === questId);
      if (!quest) throw new Error('Quest not found');
      const newUserNote: UserNote = {
        id: `note-${Date.now()}`,
        content: newNoteContent.trim(),
        timestamp: new Date().toISOString(),
        author: userId,
      };
      const normalizedNotes = normalizeQuestNotes(quest);
      const updatedQuest = { ...quest, notes: [...normalizedNotes, newUserNote] as UserNote[] };
      const response = await authFetch('/api/data/quests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedQuest),
      });
      if (!response.ok) throw new Error('Failed to save note');
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setNewNoteContent("");
      setEditingNote(null);
    } catch (e) {
      setNoteError(toErrorMessage(e));
    }
  };

  const canEditNote = (note: UserNote) => !!userId && (isAdmin || userId === note.author);

  const handleStartEditNote = (note: UserNote) => {
    if (!canEditNote(note)) return;
    setEditingNoteId(note.id);
    setEditingNoteContent(note.content);
  };

  const handleSaveEditNote = async (questId: string, noteId: string) => {
    if (!userId) return;
    try {
      const quest = questsData.find((q) => q.id === questId);
      if (!quest) throw new Error('Quest not found');
      const notes = normalizeQuestNotes(quest).map((n) =>
        n.id === noteId ? { ...n, content: editingNoteContent, timestamp: new Date().toISOString(), author: userId } : n
      );
      const updatedQuest = { ...quest, notes };
      const response = await authFetch('/api/data/quests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedQuest),
      });
      if (!response.ok) throw new Error('Failed to update note');
      await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
      setEditingNoteId(null);
      setEditingNoteContent("");
    } catch (e) {
      setNoteError(toErrorMessage(e));
    }
  };

  const handleDeleteNote = async (questId: string, noteId: string) => {
    try {
      const quest = questsData.find((q) => q.id === questId);
      if (!quest) throw new Error('Quest not found');
      const notes = normalizeQuestNotes(quest).filter((n) => n.id !== noteId);
      const updatedQuest = { ...quest, notes };
      const response = await authFetch('/api/data/quests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedQuest),
      });
      if (!response.ok) throw new Error('Failed to delete note');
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

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full">
      {noteError && <ErrorBlock error={noteError} onDismiss={() => setNoteError(null)} />}

      {/* Page header */}
      <div className="flex justify-between items-end mb-5.5">
        <div>
          <div className="grim-page-eyebrow">The Campaign Record</div>
          <h1 className="grim-page-title">The Ledger of Errands</h1>
          <p className="grim-page-sub">Every thread the party has taken up — those in motion and those laid to rest.</p>
        </div>
        {userId && (
          <button className="grim-btn is-ember" onClick={() => setIsCreating(true)}>+ New Errand</button>
        )}
      </div>

      {/* Search + filter bar */}
      <SearchAndFilter searchTerm={searchTerm} setSearchTerm={setSearchTerm} setActiveFilter={setActiveFilter} activeFilter={activeFilter} countFor={countFor} />

      <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase mb-3.5">
        Showing {filteredQuests.length} of {questsData.length} errands
      </div>

      {/* Quest cards */}
      <div className="grim-stack gap-4.5">

        {/* Inline creation form */}
        <NewQuestForm isCreating={isCreating} newQuestName={newQuestName} setNewQuestName={setNewQuestName} setCreateError={setCreateError} handleCreateQuest={handleCreateQuest} handleCancelCreate={handleCancelCreate} newQuestStatus={newQuestStatus} setNewQuestStatus={setNewQuestStatus} createError={createError} />

        {filteredQuests.length === 0 ? (
          <div className="text-center py-15 px-6 text-grim-ink-4">
            <div className="font-display text-5xl text-grim-ink-3 mb-2">~ no errands found ~</div>
            <div className="grim-mono text-sm tracking-widest-2 uppercase">
              Adjust your filters or search
            </div>
          </div>
        ) : (
          orderQuestsByHierarchy(filteredQuests).map(({ quest, depth }) => {
            const tone = getTone(quest.status);
            const notes = normalizeQuestNotes(quest);
            const isClosed = isQuestEnded(quest.status);

            const isActive = activeQuest === quest.id;
            return (
              <QuestCard key={quest.id} quest={quest} registerQuest={registerQuest} depth={depth} isActive={isActive} tone={tone} isClosed={isClosed} notes={notes} editingNoteId={editingNoteId} editingNoteContent={editingNoteContent} setEditingNoteContent={setEditingNoteContent} setEditingNoteId={setEditingNoteId} handleSaveEditNote={handleSaveEditNote} isDM={isDM} canEditNote={canEditNote} handleStartEditNote={handleStartEditNote} handleDeleteNote={handleDeleteNote} recapsData={recapsData} userId={userId} editingNote={editingNote} newNoteContent={newNoteContent} setNewNoteContent={setNewNoteContent} setEditingNote={setEditingNote} handleAddNote={handleAddNote} />
            );
          })
        )}
      </div>
    </div>
  );
}
