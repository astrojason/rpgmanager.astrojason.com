"use client";

import { useState } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { TimelineEvent,getCategoryColor,getCategoryDot,BLANK_EVENT,TimelineRow,NewEventForm,SearchAndCategory } from "./parts";

export default function TimelinePage() {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const canEdit = isAdmin || isDM;

  const { data: events = [], isPending: loading, error: queryError } = useQuery<TimelineEvent[]>({
    queryKey: ['/api/data/timeline'],
    queryFn: async () => {
      const res = await authFetch("/api/data/timeline");
      if (!res.ok) throw new Error("Failed to load timeline");
      return res.json();
    },
  });

  const [isCreating, setIsCreating] = useState(false);
  const [newEvent, setNewEvent] = useState<Omit<TimelineEvent, "id">>({ ...BLANK_EVENT });
  const [createError, setCreateError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [editError, setEditError] = useState("");

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const allCategories = Array.from(
    new Set(events.map(e => e.category).filter(Boolean) as string[])
  ).sort();

  const filtered = events.filter(e => {
    const matchSearch =
      !searchTerm.trim() ||
      e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.date ?? "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat =
      categoryFilter === "all" ||
      (e.category ?? "").toLowerCase() === categoryFilter.toLowerCase();
    return matchSearch && matchCat;
  });

  const handleCreate = async () => {
    if (!newEvent.title.trim()) { setCreateError("An event must have a title."); return; }
    if (!newEvent.date.trim()) { setCreateError("An event must have a date."); return; }
    setCreateError("");
    try {
      const res = await authFetch("/api/data/timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newEvent, category: newEvent.category || null, gm_notes: newEvent.gm_notes || null }),
      });
      if (!res.ok) throw new Error("Failed to create event");
      await res.json();
      await queryClient.invalidateQueries({ queryKey: ['/api/data/timeline'] });
      setIsCreating(false);
      setNewEvent({ ...BLANK_EVENT });
    } catch (e) {
      setCreateError(toErrorMessage(e));
    }
  };

  const handleStartEdit = (event: TimelineEvent) => {
    setEditingId(event.id);
    setEditingEvent({ ...event });
    setEditError("");
  };

  const handleSaveEdit = async () => {
    if (!editingEvent) return;
    if (!editingEvent.title.trim()) { setEditError("An event must have a title."); return; }
    if (!editingEvent.date.trim()) { setEditError("An event must have a date."); return; }
    setEditError("");
    try {
      const res = await authFetch("/api/data/timeline", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editingEvent, category: editingEvent.category || null, gm_notes: editingEvent.gm_notes || null }),
      });
      if (!res.ok) throw new Error("Failed to save event");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/timeline'] });
      setEditingId(null);
      setEditingEvent(null);
    } catch (e) {
      setEditError(toErrorMessage(e));
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await authFetch(`/api/data/timeline?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete event");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/timeline'] });
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Unrolling the annals&hellip;
        </div>
      </div>
    );
  }

  return (
    <div className="pt-9 px-14 pb-20 overflow-y-auto h-full mx-auto my-0" style={{ maxWidth: 900 }}>
      {(error || queryError) && <ErrorBlock error={error ?? queryError?.message ?? ''} onDismiss={() => setError(null)} />}

      {/* Page header */}
      <div className="flex justify-between items-end mb-5.5">
        <div>
          <div className="grim-page-eyebrow">The Remembered Road</div>
          <h1 className="grim-page-title">The Great Annals</h1>
          <p className="grim-page-sub">Major events of the realm, set down for those who would understand the age.</p>
        </div>
        {canEdit && !isCreating && (
          <button className="grim-btn is-ember" onClick={() => setIsCreating(true)}>
            + Inscribe Event
          </button>
        )}
      </div>

      {/* Search + category filter */}
      <SearchAndCategory searchTerm={searchTerm} setSearchTerm={setSearchTerm} allCategories={allCategories} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} />

      <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase mb-7">
        {filtered.length} of {events.length} events
      </div>

      {/* Inline creation form */}
      <NewEventForm isCreating={isCreating} newEvent={newEvent} setNewEvent={setNewEvent} setCreateError={setCreateError} isDM={isDM} createError={createError} setIsCreating={setIsCreating} handleCreate={handleCreate} />

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="text-center py-15 px-6 text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3 mb-2">~ no events found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase">
            Adjust your search or filters
          </div>
        </div>
      ) : (
        <div className="relative">
          {/* Vertical rail */}
          <div
            className="absolute left-5 top-0 bottom-0 w-0.5"
            style={{ background: "linear-gradient(to bottom, var(--grim-gold-2), oklch(0.68 0.115 82 / 0.2))" }}
          />

          <div className="flex flex-col gap-0">
            {filtered.map((event, idx) => {
              const dotColor = getCategoryDot(event.category);
              const catColor = getCategoryColor(event.category);
              const isEditing = editingId === event.id;
              const isLast = idx === filtered.length - 1;

              return (
                <TimelineRow key={event.id} event={event} isLast={isLast} dotColor={dotColor} isEditing={isEditing} editingEvent={editingEvent} setEditingEvent={setEditingEvent} isDM={isDM} editError={editError} setEditingId={setEditingId} setEditError={setEditError} handleSaveEdit={handleSaveEdit} catColor={catColor} canEdit={canEdit} handleStartEdit={handleStartEdit} deletingId={deletingId} handleDelete={handleDelete} />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
