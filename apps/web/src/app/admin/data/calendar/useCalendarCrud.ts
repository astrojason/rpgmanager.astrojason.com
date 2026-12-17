"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "@/utils/authFetch";
import type { CalendarData, CalendarEvent } from "@/types/interfaces";

const QUERY_KEY = ["/api/data/calendar"];

/** The calendar is one document, so every change rewrites the whole thing. */
export function useCalendarCrud() {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<Partial<CalendarEvent>>({});
  const [confirmState, setConfirmState] = useState<{ message: string; onConfirm: () => void } | null>(null);

  const { data: calendar = null, isPending: loading, error: queryError } = useQuery<CalendarData | null>({
    queryKey: QUERY_KEY,
    queryFn: () => authFetch("/api/data/calendar").then((r) => {
      if (!r.ok) throw new Error("Failed to load calendar");
      return r.json();
    }),
  });
  const events = calendar?.events || [];

  const flash = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3000);
  };

  /** Writes the calendar; returns false (with the error shown) if it failed. */
  const persist = async (updated: CalendarData, failure: string): Promise<boolean> => {
    setError("");
    try {
      const res = await authFetch("/api/data/calendar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (!res.ok) throw new Error(`Failed to save calendar (${res.status})`);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : failure);
      return false;
    }
  };

  const show = (event: CalendarEvent | null, mode: "view" | "edit" | "create", data: Partial<CalendarEvent>) => {
    setSelected(event);
    setIsEditing(mode === "edit");
    setIsCreating(mode === "create");
    setFormData(data);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.description) {
      setError("Please fill in all required fields (Name, Description)");
      return;
    }
    const event = formData as CalendarEvent;
    const updated = isCreating ? [...events, event] : events.map((e) => (e.id === event.id ? event : e));
    setIsSaving(true);
    const saved = await persist({ ...calendar!, events: updated }, "Failed to save calendar event");
    setIsSaving(false);
    if (!saved) return;
    const created = isCreating;
    show(event, "view", {});
    flash(created ? "Calendar event created successfully!" : "Calendar event updated successfully!");
  };

  const handleDelete = (event: CalendarEvent) => {
    setConfirmState({
      message: `Are you sure you want to delete "${event.name}"?`,
      onConfirm: async () => {
        setConfirmState(null);
        const remaining = events.filter((e) => e.id !== event.id);
        if (!(await persist({ ...calendar!, events: remaining }, "Failed to delete calendar event"))) return;
        setSelected(null);
        flash("Calendar event deleted successfully!");
      },
    });
  };

  const saveCurrentDate = async (current: CalendarData["current"]) => {
    if (!calendar) return false;
    const saved = await persist({ ...calendar, current }, "Failed to save current date");
    if (saved) flash("Current date updated successfully!");
    return saved;
  };

  return {
    calendar, events, loading, queryError,
    error, setError, success,
    selected, isEditing, isCreating, isSaving,
    searchTerm, setSearchTerm, formData, setFormData,
    confirmState, closeConfirm: () => setConfirmState(null),
    handleSave, handleDelete, saveCurrentDate,
    handleView: (event: CalendarEvent) => show(event, "view", {}),
    handleEdit: (event: CalendarEvent) => show(event, "edit", { ...event }),
    handleCreate: (data: Partial<CalendarEvent>) => show(null, "create", data),
    handleCancel: () => {
      setIsCreating(false);
      setIsEditing(false);
      setFormData({});
      setError("");
    },
  };
}
