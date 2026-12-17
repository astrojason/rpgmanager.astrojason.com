"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toErrorMessage } from "@/components/ErrorBlock";
import type { Quest, UserNote } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { normalizeQuestNotes } from "@/utils/questUtils";

/** Adding, editing and deleting the notes under each quest. */
export function useQuestNotes(questsData: Quest[], userId: string | undefined, isAdmin: boolean) {
  const queryClient = useQueryClient();
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [deletingNote, setDeletingNote] = useState<{ questId: string; noteId: string; message: string } | null>(null);

  const putQuest = async (quest: Quest, failure: string) => {
    const response = await authFetch('/api/data/quests', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(quest),
    });
    if (!response.ok) throw new Error(failure);
    await queryClient.invalidateQueries({ queryKey: ['/api/data/quests'] });
  };

  const handleAddNote = async (questId: string) => {
    if (!questId || !newNoteContent.trim() || !userId) return;
    setSavingNote(true);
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
      await putQuest({ ...quest, notes: [...normalizedNotes, newUserNote] as UserNote[] }, 'Failed to save note');
      setNewNoteContent("");
      setEditingNote(null);
    } catch (e) {
      setNoteError(toErrorMessage(e));
    } finally {
      setSavingNote(false);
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
    setSavingNote(true);
    try {
      const quest = questsData.find((q) => q.id === questId);
      if (!quest) throw new Error('Quest not found');
      const notes = normalizeQuestNotes(quest).map((n) =>
        n.id === noteId ? { ...n, content: editingNoteContent, timestamp: new Date().toISOString(), author: userId } : n
      );
      await putQuest({ ...quest, notes }, 'Failed to update note');
      setEditingNoteId(null);
      setEditingNoteContent("");
    } catch (e) {
      setNoteError(toErrorMessage(e));
    } finally {
      setSavingNote(false);
    }
  };

  const askDeleteNote = (questId: string, noteId: string) => {
    const note = questsData.flatMap((q) => (q.id === questId ? normalizeQuestNotes(q) : [])).find((n) => n.id === noteId);
    if (!note) return setNoteError("Note not found");
    const excerpt = note.content.length > 80 ? `${note.content.slice(0, 80)}…` : note.content;
    setDeletingNote({ questId, noteId, message: `Delete this note? "${excerpt}" It cannot be recovered.` });
  };

  const deleteNote = async () => {
    if (!deletingNote) return;
    try {
      const quest = questsData.find((q) => q.id === deletingNote.questId);
      if (!quest) throw new Error('Quest not found');
      const notes = normalizeQuestNotes(quest).filter((n) => n.id !== deletingNote.noteId);
      await putQuest({ ...quest, notes }, 'Failed to delete note');
    } catch (e) {
      setNoteError(toErrorMessage(e));
    } finally {
      setDeletingNote(null);
    }
  };

  return {
    editingNote, setEditingNote, newNoteContent, setNewNoteContent, editingNoteId, setEditingNoteId,
    editingNoteContent, setEditingNoteContent, noteError, setNoteError,
    handleAddNote, canEditNote, handleStartEditNote, handleSaveEditNote, askDeleteNote,
    savingNote, deletingNote, deleteNote, cancelDeleteNote: () => setDeletingNote(null),
  };
}
