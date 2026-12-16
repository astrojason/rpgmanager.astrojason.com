"use client";

import ReactMarkdown from "react-markdown";
import MarkdownEditor from "@/components/MarkdownEditor";
import AuthorDisplay from "@/components/AuthorDisplay";
import { Quest,UserNote } from "@/types/interfaces";
import { isLegacyNote,formatNoteTimestamp } from "@/utils/questUtils";
import Link from "next/link";
import type { Dispatch,SetStateAction } from "react";

export const STATUS_TONE: Record<string, { chip: string; word: string; rail: string; glow: boolean }> = {
  active:    { chip: "is-ember",  word: "active",   rail: "var(--grim-ember)",  glow: true },
  completed: { chip: "",          word: "completed", rail: "var(--grim-line-2)", glow: false },
  closed:    { chip: "is-dead",   word: "closed",    rail: "var(--grim-blood-2)", glow: false },
  undiscovered: { chip: "is-arcane", word: "undiscovered", rail: "var(--grim-arcane)", glow: false },
};

export function getTone(status: string) {
  return STATUS_TONE[status] ?? { chip: "is-unknown", word: status, rail: "var(--grim-bone)", glow: false };
}

export function QuestHeader({ isClosed, quest, parentQuest, parentLinkHidden, notes, tone }: {
  isClosed: boolean;
  quest: Quest;
  parentQuest: Quest | null;
  parentLinkHidden: boolean;
  notes: UserNote[];
  tone: { chip: string; word: string; rail: string; glow: boolean; };
}) {
  return (
    <div className="flex justify-between items-start gap-4">
      <div>
        <h1 className={`font-display text-5xl text-grim-gold m-0 leading-none ${isClosed ? "line-through" : "no-underline"} ${isClosed ? "opacity-70" : "opacity-100"}`}>
          {quest.name}
        </h1>
        {parentQuest && (
          <div className="grim-mono text-sm tracking-wider-3 text-grim-ink-4 uppercase mt-1.5">
            Part of{" "}
            <Link href={`/campaign/quests/${parentQuest.id}`} className="grim-link">{parentQuest.name}</Link>
            {parentLinkHidden && <span className="grim-chip is-arcane text-xs py-0 px-1.5 ml-2">hidden from players</span>}
          </div>
        )}
        <div className="grim-mono text-sm tracking-wider-3 text-grim-ink-4 uppercase mt-1.5">
          ⚑ {notes.length} {notes.length === 1 ? "note" : "notes"}
        </div>
      </div>
      <span className={`grim-chip ${tone.chip} shrink-0`}>{tone.word}</span>
    </div>
  );
}

export function Marginalia({ notes, editingNoteId, editingNoteContent, setEditingNoteContent, setEditingNoteId, handleSaveEditNote, isDM, canEditNote, handleDeleteNote }: {
  notes: UserNote[];
  editingNoteId: string | null;
  editingNoteContent: string;
  setEditingNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNoteId: Dispatch<SetStateAction<string | null>>;
  handleSaveEditNote: (noteId: string) => Promise<void>;
  isDM: boolean;
  canEditNote: (note: UserNote) => boolean;
  handleDeleteNote: (noteId: string) => Promise<void>;
}) {
  return (
    notes.length > 0 && (
      <div className="mt-5.5">
        <div className="grim-label mb-2">Marginalia</div>
        <div className="grim-stack gap-2">
          {notes.map(note => (
            <div
              key={note.id}
              className="py-2.5 px-3.5 bg-grim-bg-overlay/70 border border-grim-line"
            >
              {editingNoteId === note.id ? (
                <>
                  <MarkdownEditor value={editingNoteContent} onChange={setEditingNoteContent} />
                  <div className="flex justify-end gap-2 mt-2">
                    <button className="grim-btn is-ghost py-1 px-2.5 text-sm"
                      onClick={() => { setEditingNoteId(null); setEditingNoteContent(""); }}>
                      Cancel
                    </button>
                    <button className="grim-btn is-ember py-1 px-2.5 text-sm"
                      onClick={() => handleSaveEditNote(note.id)}>
                      Save
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-start gap-3">
                  <div className="text-lg text-grim-ink leading-normal flex-1">
                    {!isLegacyNote(note) && isDM && (
                      <span className="grim-chip is-arcane text-xs py-0 px-1.5 mr-2 align-middle">DM</span>
                    )}
                    <div className="prose prose-sm dark:prose-invert max-w-none inline">
                      <ReactMarkdown>{note.content}</ReactMarkdown>
                    </div>
                  </div>
                  <div className="flex gap-2.5 shrink-0 pt-0.5 items-center">
                    {!isLegacyNote(note) && (
                      <>
                        <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-2">
                          {formatNoteTimestamp(note)}
                        </span>
                        <AuthorDisplay uid={note.author} />
                      </>
                    )}
                    {canEditNote(note) && (
                      <>
                        <a className="grim-link text-sm font-head tracking-widest uppercase cursor-pointer"
                          onClick={() => { setEditingNoteId(note.id); setEditingNoteContent(note.content); }}>
                          edit
                        </a>
                        <a className="text-sm font-head tracking-widest uppercase cursor-pointer text-grim-blood-2 no-underline border-b border-dotted border-grim-blood-2"
                          onClick={() => handleDeleteNote(note.id)}>
                          delete
                        </a>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  );
}

export function AddNote({ userId, editingNote, newNoteContent, setNewNoteContent, setEditingNote, handleAddNote }: {
  userId: string | undefined;
  editingNote: boolean;
  newNoteContent: string;
  setNewNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNote: Dispatch<SetStateAction<boolean>>;
  handleAddNote: () => Promise<void>;
}) {
  return (
    userId && (
      <div className="mt-4.5">
        {editingNote ? (
          <div>
            <MarkdownEditor value={newNoteContent} onChange={setNewNoteContent} placeholder="Add a note to the ledger…" label="New Note" />
            <div className="flex justify-end gap-2 mt-2">
              <button className="grim-btn is-ghost py-1 px-2.5 text-sm"
                onClick={() => { setEditingNote(false); setNewNoteContent(""); }}>
                Cancel
              </button>
              <button className="grim-btn is-ember py-1 px-2.5 text-sm"
                onClick={handleAddNote} disabled={!newNoteContent.trim()}>
                Add Note
              </button>
            </div>
          </div>
        ) : (
          <a className="grim-link inline-block font-head text-base tracking-wider-3 uppercase cursor-pointer"
            onClick={() => { setEditingNote(true); setNewNoteContent(""); }}>
            + Add note
          </a>
        )}
      </div>
    )
  );
}
