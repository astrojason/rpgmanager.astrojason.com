"use client";

import { useSyncExternalStore } from "react";

type Area = "localStorage" | "sessionStorage";

// Nothing is pushed: callers keep their own state once they write.
const subscribe = () => () => {};
const none = () => null;

function read(area: Area, key: string): { value: string | null; error: string | null } {
  try {
    return { value: window[area].getItem(key), error: null };
  } catch (e) {
    return { value: null, error: e instanceof Error ? e.message : String(e) };
  }
}

/** A value saved in browser storage, safe to use during server rendering. */
export function useStoredString(area: Area, key: string) {
  const value = useSyncExternalStore(subscribe, () => read(area, key).value, none);
  const error = useSyncExternalStore(subscribe, () => read(area, key).error, none);
  return { value, error };
}
