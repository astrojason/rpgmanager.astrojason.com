"use client";

import { useEffectiveUserId } from '@/lib/useEffectiveUserId';
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { normalizeQuestNotes } from '@/utils/questUtils';
import ErrorBlock from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { isQuestEnded } from "@/utils/questStatus";
import { orderQuestsByHierarchy } from "@/utils/questHierarchy";
import { getTone,QuestCard,NewQuestForm,SearchAndFilter } from "./parts";
import { useNewQuest } from "./useNewQuest";
import { useQuestList } from "./useQuestList";
import { useQuestNotes } from "./useQuestNotes";

export default function QuestsPage() {
  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const {
    questsData, recapsData, loading, searchTerm, setSearchTerm, activeFilter, setActiveFilter,
    activeQuest, registerQuest, filteredQuests, countFor,
  } = useQuestList();
  const {
    isCreating, setIsCreating, newQuestName, setNewQuestName, newQuestStatus, setNewQuestStatus,
    createError, setCreateError, creating, handleCreateQuest, handleCancelCreate,
  } = useNewQuest();
  const {
    editingNote, setEditingNote, newNoteContent, setNewNoteContent, editingNoteId, setEditingNoteId,
    editingNoteContent, setEditingNoteContent, noteError, setNoteError,
    handleAddNote, canEditNote, handleStartEditNote, handleSaveEditNote, askDeleteNote,
    savingNote, deletingNote, deleteNote, cancelDeleteNote,
  } = useQuestNotes(questsData, userId, isAdmin);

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
      {deletingNote && <ConfirmModal message={deletingNote.message} onConfirm={deleteNote} onCancel={cancelDeleteNote} />}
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
        <NewQuestForm isCreating={isCreating} newQuestName={newQuestName} setNewQuestName={setNewQuestName} setCreateError={setCreateError} handleCreateQuest={handleCreateQuest} handleCancelCreate={handleCancelCreate} newQuestStatus={newQuestStatus} setNewQuestStatus={setNewQuestStatus} createError={createError} creating={creating} />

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
              <QuestCard key={quest.id} quest={quest} registerQuest={registerQuest} depth={depth} isActive={isActive} tone={tone} isClosed={isClosed} notes={notes} editingNoteId={editingNoteId} editingNoteContent={editingNoteContent} setEditingNoteContent={setEditingNoteContent} setEditingNoteId={setEditingNoteId} handleSaveEditNote={handleSaveEditNote} isDM={isDM} canEditNote={canEditNote} handleStartEditNote={handleStartEditNote} handleDeleteNote={askDeleteNote} savingNote={savingNote} recapsData={recapsData} userId={userId} editingNote={editingNote} newNoteContent={newNoteContent} setNewNoteContent={setNewNoteContent} setEditingNote={setEditingNote} handleAddNote={handleAddNote} />
            );
          })
        )}
      </div>
    </div>
  );
}
