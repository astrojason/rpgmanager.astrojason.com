"use client";

import { useEffect, useMemo, useState } from "react";
import { useStoredString } from "@/hooks/useStoredString";
import type { NPC } from "@/types/interfaces";
import type { useNpcCrud } from "./useNpcCrud";

const DONE_KEY = "npcReviewDoneIds";
const CURSOR_KEY = "npcReviewCursorId";

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

/** The next NPC after `afterId` (wrapping round) that isn't done yet, or null when all are. */
function nextUnreviewed(npcs: NPC[], done: Set<string>, afterId: string | null): NPC | null {
  const start = afterId ? Math.max(0, npcs.findIndex((n) => n.id === afterId) + 1) : 0;
  const ordered = [...npcs.slice(start), ...npcs.slice(0, start)];
  return ordered.find((n) => !done.has(n.id)) ?? null;
}

function parseDone(stored: string | null): { done: Set<string>; error: string | null } {
  try {
    return { done: new Set(stored ? JSON.parse(stored) : []), error: null };
  } catch (e) {
    return { done: new Set(), error: message(e, "unreadable value") };
  }
}

/** "Review" mode: edit NPCs one at a time, with progress kept in localStorage. */
export function useNpcReview(crud: ReturnType<typeof useNpcCrud>) {
  const [active, setActive] = useState(false);
  const storedDone = useStoredString("localStorage", DONE_KEY);
  const storedCursor = useStoredString("localStorage", CURSOR_KEY);
  // What this visit has changed; until then progress is whatever was saved.
  const [changed, setChanged] = useState<{ done?: Set<string>; cursor?: string | null }>({});
  const { setError, setSuccess } = crud;

  const restored = useMemo(() => parseDone(storedDone.value), [storedDone.value]);
  const doneIds = changed.done ?? restored.done;
  const cursorId = changed.cursor !== undefined ? changed.cursor : storedCursor.value;
  const setDoneIds = (done: Set<string>) => setChanged((c) => ({ ...c, done }));
  const setCursorId = (cursor: string | null) => setChanged((c) => ({ ...c, cursor }));

  const restoreError = storedDone.error ?? storedCursor.error ?? restored.error;
  useEffect(() => {
    if (restoreError) setError(`Could not restore review progress from localStorage: ${restoreError}`);
  }, [restoreError, setError]);

  const persist = (done: Set<string>, cursor: string | null) => {
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify(Array.from(done)));
      if (cursor) localStorage.setItem(CURSOR_KEY, cursor);
      else localStorage.removeItem(CURSOR_KEY);
    } catch (e) {
      setError(message(e, "Could not save review progress to localStorage"));
    }
  };

  const flash = (text: string, ms: number) => {
    setSuccess(text);
    setTimeout(() => setSuccess(""), ms);
  };

  const open = (npc: NPC, done: Set<string>) => {
    crud.handleEdit(npc);
    setCursorId(npc.id);
    persist(done, npc.id);
  };

  const close = () => {
    crud.setSelected(null);
    crud.handleCancel();
  };

  const start = (resume: boolean) => {
    setActive(true);
    const next = nextUnreviewed(crud.items, doneIds, resume ? cursorId : null);
    if (next) open(next, doneIds);
    else close();
  };

  const markDoneAndNext = () => {
    if (!crud.selected) return;
    const done = new Set(doneIds).add(crud.selected.id);
    setDoneIds(done);
    const next = nextUnreviewed(crud.items, done, crud.selected.id);
    if (next) return open(next, done);
    setCursorId(null);
    persist(done, null);
    setActive(false);
    close();
    flash("Review complete!", 3000);
  };

  const skip = () => {
    if (!crud.selected) return;
    const next = nextUnreviewed(crud.items, doneIds, crud.selected.id);
    if (next) return open(next, doneIds);
    setActive(false);
    close();
  };

  const reset = () => {
    setDoneIds(new Set());
    setCursorId(null);
    try {
      localStorage.removeItem(DONE_KEY);
      localStorage.removeItem(CURSOR_KEY);
    } catch (e) {
      setError(message(e, "Could not clear review progress from localStorage"));
    }
    flash("Review progress reset", 2000);
  };

  return {
    active,
    doneCount: doneIds.size,
    hasProgress: doneIds.size > 0 || !!cursorId,
    start,
    markDoneAndNext,
    skip,
    reset,
    exit: () => setActive(false),
  };
}
