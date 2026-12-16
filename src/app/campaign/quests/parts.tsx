"use client";

import ReactMarkdown from 'react-markdown';
import MarkdownEditor from '@/components/MarkdownEditor';
import AuthorDisplay from '@/components/AuthorDisplay';
import { Quest,SessionRecap,UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import { isLegacyNote,formatNoteTimestamp } from '@/utils/questUtils';
import { getRecapsForQuest } from "@/utils/entityTags";
import ErrorBlock from "@/components/ErrorBlock";
import Link from "next/link";
import { QUEST_STATUS_OPTIONS } from "@/utils/questStatus";
import type { Dispatch,SetStateAction } from "react";

const DEPTH_INDENT = ["", "ml-8", "ml-16"];

const STATUS_TONE: Record<string, { chip: string; word: string; rail: string; railClass: string; glow: boolean }> = {
  active:       { chip: "is-ember",  word: "active",       rail: "var(--grim-ember)",   railClass: "bg-grim-ember",   glow: true },
  rumored:      { chip: "is-arcane", word: "rumored",      rail: "var(--grim-arcane)",  railClass: "bg-grim-arcane",  glow: false },
  completed:    { chip: "",          word: "completed",    rail: "var(--grim-line-2)",  railClass: "bg-grim-line-2",  glow: false },
  closed:       { chip: "is-dead",   word: "closed",       rail: "var(--grim-blood-2)", railClass: "bg-grim-blood-2", glow: false },
  undiscovered: { chip: "is-arcane", word: "undiscovered", rail: "var(--grim-arcane)",  railClass: "bg-grim-arcane",  glow: false },
};

export function getTone(status: string) {
  return STATUS_TONE[status] ?? { chip: "is-unknown", word: status, rail: "var(--grim-bone)", railClass: "bg-grim-bone", glow: false };
}

const FILTERS = [
  { id: "all",          label: "All Errands" },
  { id: "active",       label: "Active" },
  { id: "rumored",      label: "Rumored" },
  { id: "completed",    label: "Completed" },
  { id: "closed",       label: "Closed" },
  { id: "undiscovered", label: "Undiscovered" },
];

export function SearchAndFilter({ searchTerm, setSearchTerm, setActiveFilter, activeFilter, countFor }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  setActiveFilter: Dispatch<SetStateAction<string>>;
  activeFilter: string;
  countFor: (filterId: string) => number;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-5.5">
      <div className="relative flex-1 min-w-70">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Seek an errand by name or note…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl pointer-events-none"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      <div className="flex gap-1 p-1 bg-grim-bg-3 border border-grim-line">
        {FILTERS.map(f => (
          <button
            key={f.id}
            onClick={() => { setActiveFilter(f.id); setSearchTerm(""); }}
            className={`grim-btn ${activeFilter === f.id ? "is-ember" : "is-ghost"} py-1.5 px-3 border ${activeFilter === f.id ? "border-grim-ember" : "border-transparent"} ${activeFilter === f.id ? "" : "bg-transparent"}`}
          >
            {f.label}
            <span className="grim-mono text-sm opacity-70 ml-0.5">{countFor(f.id)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function NewQuestForm({ isCreating, newQuestName, setNewQuestName, setCreateError, handleCreateQuest, handleCancelCreate, newQuestStatus, setNewQuestStatus, createError, creating }: {
  isCreating: boolean;
  newQuestName: string;
  setNewQuestName: Dispatch<SetStateAction<string>>;
  setCreateError: Dispatch<SetStateAction<string>>;
  handleCreateQuest: () => Promise<void>;
  handleCancelCreate: () => void;
  newQuestStatus: string;
  setNewQuestStatus: Dispatch<SetStateAction<string>>;
  createError: string;
  creating: boolean;
}) {
  return (
    isCreating && (
      <section className="grim-tome py-5.5 px-6.5">
        <div className="grim-label mb-3.5">New Errand</div>
        <div className="flex flex-col gap-3">
          <div>
            <div className="grim-label mb-1.5">Name</div>
            <input
              autoFocus
              value={newQuestName}
              onChange={(e) => { setNewQuestName(e.target.value); setCreateError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleCreateQuest(); if (e.key === "Escape") handleCancelCreate(); }}
              placeholder="Enter errand name…"
              className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2.25 px-3.5 outline-none"
            />
          </div>
          <div>
            <div className="grim-label mb-1.5">Status</div>
            <select
              value={newQuestStatus}
              onChange={(e) => setNewQuestStatus(e.target.value)}
              className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2.25 px-3.5 outline-none"
            >
              {QUEST_STATUS_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          {createError && <ErrorBlock error={createError} onDismiss={() => setCreateError("")} />}
          <div className="flex justify-end gap-2 mt-1">
            <button className="grim-btn is-ghost" onClick={handleCancelCreate}>Cancel</button>
            <button className="grim-btn is-ember" onClick={handleCreateQuest} disabled={creating || !newQuestName.trim()}>{creating ? "Saving…" : "Save"}</button>
          </div>
        </div>
      </section>
    )
  );
}

export function QuestCard({ quest, registerQuest, depth, isActive, tone, isClosed, notes, editingNoteId, editingNoteContent, setEditingNoteContent, setEditingNoteId, handleSaveEditNote, isDM, canEditNote, handleStartEditNote, handleDeleteNote, savingNote, recapsData, userId, editingNote, newNoteContent, setNewNoteContent, setEditingNote, handleAddNote }: {
  quest: Quest;
  registerQuest: (key: string, el: HTMLElement | null) => void;
  depth: number;
  isActive: boolean;
  tone: { chip: string; word: string; rail: string; railClass: string; glow: boolean; };
  isClosed: boolean;
  notes: UserNote[];
  editingNoteId: string | null;
  editingNoteContent: string;
  setEditingNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNoteId: Dispatch<SetStateAction<string | null>>;
  handleSaveEditNote: (questId: string, noteId: string) => Promise<void>;
  isDM: boolean;
  canEditNote: (note: UserNote) => boolean;
  handleStartEditNote: (note: UserNote) => void;
  handleDeleteNote: (questId: string, noteId: string) => void;
  savingNote: boolean;
  recapsData: SessionRecap[];
  userId: string | undefined;
  editingNote: string | null;
  newNoteContent: string;
  setNewNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNote: Dispatch<SetStateAction<string | null>>;
  handleAddNote: (questId: string) => Promise<void>;
}) {
  return (
    <section
      key={quest.id}
      ref={(el) => { registerQuest(quest.id, el); }}
      data-quest-depth={depth}
      className={`grim-tome${isActive ? " is-bordered" : ""} p-0 overflow-hidden flex scroll-mt-6 ${DEPTH_INDENT[Math.min(depth, DEPTH_INDENT.length - 1)]}`}
    >
      {/* Left color rail */}
      <div
        className={`w-1.5 shrink-0 ${tone.railClass}`}
        style={{ boxShadow: tone.glow ? `0 0 12px ${tone.rail}` : "none" }}
      />

      <div className="flex-1 py-5.5 px-6.5">
        {/* Title row */}
        <div className="flex justify-between items-start gap-4">
          <div>
            <h3 className={`font-display text-4xl text-grim-gold m-0 leading-none ${isClosed ? "line-through opacity-70" : "no-underline opacity-100"}`}>
              {quest.name}
            </h3>
            <div className="grim-mono text-sm tracking-wider-4 text-grim-ink-4 uppercase mt-1.5">
              ⚑ {notes.length} {notes.length === 1 ? "note" : "notes"}
            </div>
          </div>
          <span className={`grim-chip ${tone.chip} shrink-0`}>{tone.word}</span>
        </div>

        {/* Notes / Marginalia */}
        <QuestNotes notes={notes} editingNoteId={editingNoteId} editingNoteContent={editingNoteContent} setEditingNoteContent={setEditingNoteContent} setEditingNoteId={setEditingNoteId} handleSaveEditNote={handleSaveEditNote} quest={quest} isDM={isDM} canEditNote={canEditNote} handleStartEditNote={handleStartEditNote} handleDeleteNote={handleDeleteNote} savingNote={savingNote} />

        {/* GM Notes */}
        {(() => {
          const gmNotes = quest.gm_notes;
          if (!isDM || !gmNotes || typeof gmNotes !== "string" || gmNotes.trim() === "" || gmNotes.trim().toLowerCase() === "null") return null;
          return (
            <div className="mt-4.5">
              <div className="grim-label mb-2 text-grim-arcane">GM&apos;s Compendium</div>
              <div
                className="grim-flavor text-lg text-grim-ink-2 border-grim-arcane"
                style={{ lineHeight: 1.6 }}
                dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(gmNotes, true) }}
              />
            </div>
          );
        })()}

        {/* Session back-references */}
        <SessionReferences recapsData={recapsData} quest={quest} />

        {/* Add Note */}
        <AddNote savingNote={savingNote} userId={userId} editingNote={editingNote} quest={quest} newNoteContent={newNoteContent} setNewNoteContent={setNewNoteContent} setEditingNote={setEditingNote} handleAddNote={handleAddNote} />
      </div>
    </section>
  );
}

function QuestNotes({ notes, editingNoteId, editingNoteContent, setEditingNoteContent, setEditingNoteId, handleSaveEditNote, quest, isDM, canEditNote, handleStartEditNote, handleDeleteNote, savingNote }: {
  notes: UserNote[];
  editingNoteId: string | null;
  editingNoteContent: string;
  setEditingNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNoteId: Dispatch<SetStateAction<string | null>>;
  handleSaveEditNote: (questId: string, noteId: string) => Promise<void>;
  quest: Quest;
  isDM: boolean;
  canEditNote: (note: UserNote) => boolean;
  handleStartEditNote: (note: UserNote) => void;
  handleDeleteNote: (questId: string, noteId: string) => void;
  savingNote: boolean;
}) {
  return (
    notes.length > 0 && (
      <div className="mt-4.5">
        <div className="grim-label mb-2">Marginalia</div>
        <div className="grim-stack gap-2">
          {notes.map((note) => (
            <div
              key={note.id}
              className="py-2.5 px-3.5 bg-grim-bg-overlay/70 border border-grim-line"
            >
              {editingNoteId === note.id ? (
                <>
                  <MarkdownEditor value={editingNoteContent} onChange={setEditingNoteContent} />
                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      className="grim-btn is-ghost py-1 px-2.5 text-sm"
                      onClick={() => { setEditingNoteId(null); setEditingNoteContent(""); }}
                    >
                      Cancel
                    </button>
                    <button
                      className="grim-btn is-ember py-1 px-2.5 text-sm"
                      onClick={() => handleSaveEditNote(quest.id, note.id)}
                      disabled={savingNote}
                    >
                      {savingNote ? "Saving…" : "Save"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-start gap-3">
                  <div className="text-lg text-grim-ink leading-normal flex-1">
                    {!isLegacyNote(note) && isDM && (
                      <span className="grim-chip is-arcane text-xs py-0.25 px-1.5 mr-2 align-middle">DM</span>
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
                        <a
                          className="grim-link text-sm font-head tracking-widest uppercase cursor-pointer"
                          onClick={() => handleStartEditNote(note)}
                        >
                          edit
                        </a>
                        <a
                          className="text-sm font-head tracking-widest uppercase cursor-pointer text-grim-blood-2 no-underline border-b border-dotted border-grim-blood-2"
                          onClick={() => handleDeleteNote(quest.id, note.id)}
                        >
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

function SessionReferences({ recapsData, quest }: {
  recapsData: SessionRecap[];
  quest: Quest;
}) {
  return (
    (() => {
      const appearances = getRecapsForQuest(recapsData, quest.id);
      if (appearances.length === 0) return null;
      return (
        <div className="mt-4.5">
          <div className="grim-label mb-2">Appeared in Sessions</div>
          <div className="grim-stack gap-1">
            {appearances.map(r => (
              <Link
                key={r.id ?? r.date}
                href={`/campaign/recaps/${r.id ?? r.date}`}
                className="no-underline flex justify-between items-baseline gap-3 py-1.5 px-2.5 bg-grim-bg-overlay/50 border border-grim-line"
              >
                <span className="font-head text-lg text-grim-gold-2 tracking-wide">{r.title}</span>
                <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 shrink-0">{r.date}</span>
              </Link>
            ))}
          </div>
        </div>
      );
    })()
  );
}

function AddNote({ savingNote, userId, editingNote, quest, newNoteContent, setNewNoteContent, setEditingNote, handleAddNote }: {
  savingNote: boolean;
  userId: string | undefined;
  editingNote: string | null;
  quest: Quest;
  newNoteContent: string;
  setNewNoteContent: Dispatch<SetStateAction<string>>;
  setEditingNote: Dispatch<SetStateAction<string | null>>;
  handleAddNote: (questId: string) => Promise<void>;
}) {
  return (
    userId && (
      <div className="mt-3.5">
        {editingNote === quest.id ? (
          <div>
            <MarkdownEditor
              value={newNoteContent}
              onChange={setNewNoteContent}
              placeholder="Add a note to the ledger…"
              label="New Note"
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                className="grim-btn is-ghost py-1 px-2.5 text-sm"
                onClick={() => { setEditingNote(null); setNewNoteContent(""); }}
              >
                Cancel
              </button>
              <button
                className="grim-btn is-ember py-1 px-2.5 text-sm"
                onClick={() => handleAddNote(quest.id)}
                disabled={savingNote || !newNoteContent.trim()}
              >
                {savingNote ? "Saving…" : "Add Note"}
              </button>
            </div>
          </div>
        ) : (
          <a
            className="grim-link inline-block font-head text-base tracking-wider-3 uppercase cursor-pointer"
            onClick={() => { setEditingNote(quest.id); setNewNoteContent(""); }}
          >
            + Add note
          </a>
        )}
      </div>
    )
  );
}
