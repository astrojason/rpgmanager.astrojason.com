"use client";

import ReactMarkdown from "react-markdown";
import MarkdownEditor from "@/components/MarkdownEditor";
import type { Dispatch,SetStateAction } from "react";

const inputClass =
  "w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl py-2.25 px-3.5 outline-none";

export interface TimelineEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  category?: string;
  gm_notes?: string;
}

export const CATEGORIES = [
  { id: "Battle",    color: "var(--grim-ember-2)",  dot: "oklch(0.72 0.165 48)" },
  { id: "Discovery", color: "var(--grim-moss)",     dot: "oklch(0.55 0.090 145)" },
  { id: "Political", color: "var(--grim-arcane)",   dot: "oklch(0.65 0.150 285)" },
  { id: "Death",     color: "oklch(0.55 0.04 30)",  dot: "oklch(0.45 0.05 30)" },
  { id: "Prophecy",  color: "var(--grim-gold)",     dot: "oklch(0.84 0.115 85)" },
  { id: "Magic",     color: "var(--grim-arcane)",   dot: "oklch(0.55 0.12 285)" },
];

export function getCategoryColor(category?: string): string {
  if (!category) return "var(--grim-gold-2)";
  const found = CATEGORIES.find(c => c.id.toLowerCase() === category.toLowerCase());
  return found ? found.color : "var(--grim-ink-3)";
}

export function getCategoryDot(category?: string): string {
  if (!category) return "oklch(0.68 0.115 82)";
  const found = CATEGORIES.find(c => c.id.toLowerCase() === category.toLowerCase());
  return found ? found.dot : "var(--grim-ink-3)";
}

export const BLANK_EVENT: Omit<TimelineEvent, "id"> = {
  title: "",
  date: "",
  description: "",
  category: "",
  gm_notes: "",
};

export function SearchAndCategory({ searchTerm, setSearchTerm, allCategories, categoryFilter, setCategoryFilter }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  allCategories: string[];
  categoryFilter: string;
  setCategoryFilter: Dispatch<SetStateAction<string>>;
}) {
  return (
    <section className="flex gap-3 flex-wrap mb-5.5">
      <div className="relative flex-1 min-w-60">
        <input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Search the annals…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl pointer-events-none"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      {allCategories.length > 0 && (
        <div className="flex gap-1 flex-wrap items-center">
          <button
            className={`grim-btn ${categoryFilter === "all" ? "is-ember" : "is-ghost"} py-1.5 px-3`}
            onClick={() => setCategoryFilter("all")}
          >
            All
          </button>
          {allCategories.map(cat => (
            <button
              key={cat}
              className={`grim-btn ${categoryFilter === cat ? "is-ember" : "is-ghost"} py-1.5 px-3`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function NewEventForm({ isCreating, newEvent, setNewEvent, setCreateError, isDM, createError, setIsCreating, handleCreate }: {
  isCreating: boolean;
  newEvent: Omit<TimelineEvent, "id">;
  setNewEvent: Dispatch<SetStateAction<Omit<TimelineEvent, "id">>>;
  setCreateError: Dispatch<SetStateAction<string>>;
  isDM: boolean;
  createError: string;
  setIsCreating: Dispatch<SetStateAction<boolean>>;
  handleCreate: () => Promise<void>;
}) {
  return (
    isCreating && (
      <div className="grim-tome mb-8 py-5.5 px-6.5">
        <div className="grim-label mb-3.5">New Event</div>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="grim-label mb-1.5">Title</div>
              <input autoFocus value={newEvent.title} onChange={e => { setNewEvent(p => ({ ...p, title: e.target.value })); setCreateError(""); }} placeholder="Event title…" className={inputClass} />
            </div>
            <div>
              <div className="grim-label mb-1.5">In-World Date</div>
              <input value={newEvent.date} onChange={e => { setNewEvent(p => ({ ...p, date: e.target.value })); setCreateError(""); }} placeholder="e.g. Year 847, Readying 14" className={inputClass} />
            </div>
          </div>
          <div>
            <div className="grim-label mb-1.5">Category</div>
            <div className="flex gap-1.5 flex-wrap mb-1.5">
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  type="button"
                  className={`grim-btn ${newEvent.category === c.id ? "is-ember" : "is-ghost"} py-1 px-2.5 text-base`}
                  onClick={() => setNewEvent(p => ({ ...p, category: p.category === c.id ? "" : c.id }))}
                >
                  {c.id}
                </button>
              ))}
            </div>
            <input value={newEvent.category ?? ""} onChange={e => setNewEvent(p => ({ ...p, category: e.target.value }))} placeholder="Or type a custom category…" className={inputClass} />
          </div>
          <div>
            <MarkdownEditor value={newEvent.description} onChange={v => setNewEvent(p => ({ ...p, description: v }))} label="Description" rows={4} />
          </div>
          {isDM && (
            <div>
              <MarkdownEditor value={newEvent.gm_notes ?? ""} onChange={v => setNewEvent(p => ({ ...p, gm_notes: v }))} label="GM Notes (DM only)" rows={3} />
            </div>
          )}
          {createError && (
            <div className="grim-mono text-sm text-grim-blood-2 tracking-wider-2">{createError}</div>
          )}
          <div className="flex justify-end gap-2">
            <button className="grim-btn is-ghost" onClick={() => { setIsCreating(false); setNewEvent({ ...BLANK_EVENT }); setCreateError(""); }}>Cancel</button>
            <button className="grim-btn is-ember" onClick={handleCreate} disabled={!newEvent.title.trim() || !newEvent.date.trim()}>Inscribe</button>
          </div>
        </div>
      </div>
    )
  );
}

export function TimelineRow({ event, isLast, dotColor, isEditing, editingEvent, setEditingEvent, isDM, editError, setEditingId, setEditError, handleSaveEdit, catColor, canEdit, handleStartEdit, deletingId, handleDelete }: {
  event: TimelineEvent;
  isLast: boolean;
  dotColor: string;
  isEditing: boolean;
  editingEvent: TimelineEvent | null;
  setEditingEvent: Dispatch<SetStateAction<TimelineEvent | null>>;
  isDM: boolean;
  editError: string;
  setEditingId: Dispatch<SetStateAction<string | null>>;
  setEditError: Dispatch<SetStateAction<string>>;
  handleSaveEdit: () => Promise<void>;
  catColor: string;
  canEdit: boolean;
  handleStartEdit: (event: TimelineEvent) => void;
  deletingId: string | null;
  handleDelete: (id: string) => Promise<void>;
}) {
  return (
    <div key={event.id} className={`flex gap-5 ${isLast ? "pb-0" : "pb-8"}`}>
      {/* Timeline dot */}
      <div className="relative shrink-0 w-10.5">
        <div
          className="absolute left-2.75 top-4 w-5 h-5 rounded-full border-2 border-grim-bg-2"
          style={{ background: dotColor, boxShadow: `0 0 10px ${dotColor}80`, zIndex: 1 }}
        />
      </div>

      {/* Event card */}
      <div className="flex-1 min-w-0">
        {isEditing && editingEvent ? (
          <EditEventForm editingEvent={editingEvent} setEditingEvent={setEditingEvent} isDM={isDM} editError={editError} setEditingId={setEditingId} setEditError={setEditError} handleSaveEdit={handleSaveEdit} />
        ) : (
          <EventCard event={event} catColor={catColor} canEdit={canEdit} handleStartEdit={handleStartEdit} deletingId={deletingId} handleDelete={handleDelete} isDM={isDM} />
        )}
      </div>
    </div>
  );
}

export function EditEventForm({ editingEvent, setEditingEvent, isDM, editError, setEditingId, setEditError, handleSaveEdit }: {
  editingEvent: TimelineEvent;
  setEditingEvent: Dispatch<SetStateAction<TimelineEvent | null>>;
  isDM: boolean;
  editError: string;
  setEditingId: Dispatch<SetStateAction<string | null>>;
  setEditError: Dispatch<SetStateAction<string>>;
  handleSaveEdit: () => Promise<void>;
}) {
  return (
    <div className="grim-tome py-5.5 px-6.5">
      <div className="grim-label mb-3.5">Edit Event</div>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="grim-label mb-1.5">Title</div>
            <input autoFocus value={editingEvent.title} onChange={e => setEditingEvent(p => p ? { ...p, title: e.target.value } : p)} className={inputClass} />
          </div>
          <div>
            <div className="grim-label mb-1.5">In-World Date</div>
            <input value={editingEvent.date} onChange={e => setEditingEvent(p => p ? { ...p, date: e.target.value } : p)} className={inputClass} />
          </div>
        </div>
        <div>
          <div className="grim-label mb-1.5">Category</div>
          <div className="flex gap-1.5 flex-wrap mb-1.5">
            {CATEGORIES.map(c => (
              <button
                key={c.id}
                type="button"
                className={`grim-btn ${editingEvent.category === c.id ? "is-ember" : "is-ghost"} py-1 px-2.5 text-base`}
                onClick={() => setEditingEvent(p => p ? { ...p, category: p.category === c.id ? "" : c.id } : p)}
              >
                {c.id}
              </button>
            ))}
          </div>
          <input value={editingEvent.category ?? ""} onChange={e => setEditingEvent(p => p ? { ...p, category: e.target.value } : p)} placeholder="Or type a custom category…" className={inputClass} />
        </div>
        <div>
          <MarkdownEditor value={editingEvent.description} onChange={v => setEditingEvent(p => p ? { ...p, description: v } : p)} label="Description" rows={4} />
        </div>
        {isDM && (
          <div>
            <MarkdownEditor value={editingEvent.gm_notes ?? ""} onChange={v => setEditingEvent(p => p ? { ...p, gm_notes: v } : p)} label="GM Notes (DM only)" rows={3} />
          </div>
        )}
        {editError && (
          <div className="grim-mono text-sm text-grim-blood-2 tracking-wider-2">{editError}</div>
        )}
        <div className="flex justify-end gap-2">
          <button className="grim-btn is-ghost" onClick={() => { setEditingId(null); setEditingEvent(null); setEditError(""); }}>Cancel</button>
          <button className="grim-btn is-ember" onClick={handleSaveEdit} disabled={!editingEvent.title.trim() || !editingEvent.date.trim()}>Save</button>
        </div>
      </div>
    </div>
  );
}

export function EventCard({ event, catColor, canEdit, handleStartEdit, deletingId, handleDelete, isDM }: {
  event: TimelineEvent;
  catColor: string;
  canEdit: boolean;
  handleStartEdit: (event: TimelineEvent) => void;
  deletingId: string | null;
  handleDelete: (id: string) => Promise<void>;
  isDM: boolean;
}) {
  return (
    <div className="grim-tome py-4.5 px-5.5">
      {/* Header row */}
      <div className="flex justify-between items-start gap-3 mb-2.5">
        <div className="min-w-0">
          <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-4 uppercase mb-1">
            {event.date}
          </div>
          <h3 className="font-display text-4xl text-grim-gold m-0" style={{ lineHeight: 1.1 }}>
            {event.title}
          </h3>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {event.category && (
            <span
              className="font-mono text-sm tracking-wider-3 uppercase py-0.5 px-2"
              style={{ color: catColor, border: `1px solid ${catColor}80` }}
            >
              {event.category}
            </span>
          )}
          {canEdit && (
            <div className="flex gap-1.5">
              <button className="grim-btn is-ghost py-1 px-2.5 text-sm" onClick={() => handleStartEdit(event)}>
                Edit
              </button>
              <button
                className="grim-btn is-blood py-1 px-2.5 text-sm"
                disabled={deletingId === event.id}
                onClick={() => handleDelete(event.id)}
              >
                {deletingId === event.id ? "…" : "Delete"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      {event.description && (
        <div className="prose prose-sm dark:prose-invert max-w-none text-lg text-grim-ink-2" style={{ lineHeight: 1.65 }}>
          <ReactMarkdown>{event.description}</ReactMarkdown>
        </div>
      )}

      {/* GM Notes */}
      {isDM && event.gm_notes && event.gm_notes.trim() && event.gm_notes.trim().toLowerCase() !== "null" && (
        <div className="mt-3.5 pt-3 border-t border-dashed border-grim-line">
          <div className="grim-label mb-1.5 text-grim-arcane">GM&apos;s Compendium</div>
          <div className="prose prose-sm dark:prose-invert max-w-none text-lg text-grim-ink-3" style={{ lineHeight: 1.55 }}>
            <ReactMarkdown>{event.gm_notes}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
