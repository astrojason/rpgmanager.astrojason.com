"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toErrorMessage } from "@/components/ErrorBlock";
import type { UserNote } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from "@/utils/fetchJson";
import { assertOk } from "@/utils/httpError";

/** A collection endpoint, cached under its URL. */
export function useRecords<T>(url: string) {
  return useQuery<T[]>({ queryKey: [url], queryFn: () => fetchJson<T[]>(url) });
}

/**
 * Save, delete and note updates against one collection endpoint. Each reports failure through
 * `setError` and resolves to whether it worked.
 */
export function useRecordActions(url: string, setError: (message: string) => void) {
  const queryClient = useQueryClient();

  const send = async (target: string, init: RequestInit, context: string) => {
    setError("");
    try {
      await assertOk(await authFetch(target, init), context);
      return true;
    } catch (e) {
      setError(toErrorMessage(e));
      return false;
    }
  };

  const write = async (method: "PUT" | "PATCH", body: unknown) => {
    const init = { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    const ok = await send(url, init, `Saving to ${url}`);
    if (ok) await queryClient.invalidateQueries({ queryKey: [url] });
    return ok;
  };

  return {
    save: (record: unknown) => write("PUT", record),
    saveNotes: (id: string, notes: UserNote[]) => write("PATCH", { id, notes }),
    remove: (id: string) => send(`${url}?id=${id}`, { method: "DELETE" }, `Deleting from ${url}`),
  };
}
