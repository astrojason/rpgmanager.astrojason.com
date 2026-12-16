import { fetchJson } from "@/utils/fetchJson";

export const BACKUP_ENDPOINTS = [
  { key: "npcs", url: "/api/data/npcs" },
  { key: "pcs", url: "/api/data/pcs" },
  { key: "locations", url: "/api/data/locations" },
  { key: "factions", url: "/api/data/factions" },
  { key: "quests", url: "/api/data/quests" },
  { key: "items", url: "/api/data/items" },
  { key: "deities", url: "/api/data/deities" },
  { key: "lore", url: "/api/data/lore" },
  { key: "timeline", url: "/api/data/timeline" },
  { key: "sessionRecaps", url: "/api/data/session-recaps" },
  { key: "calendar", url: "/api/data/calendar" },
  { key: "nextSession", url: "/api/data/next-session" },
  { key: "campaignChapter", url: "/api/data/campaign-chapter" },
] as const;

export interface CampaignBackup {
  exportedAt: string;
  appVersion: string;
  data: Record<string, unknown>;
}

interface Options {
  fetcher?: (url: string) => Promise<unknown>;
  now?: Date;
  appVersion: string;
  onProgress?: (done: number, total: number) => void;
}

/**
 * Reads every campaign dataset through the normal API (so it contains exactly what the signed-in
 * role may see — for the DM that includes GM notes). All-or-nothing: if any dataset fails, the
 * whole backup fails with every failure listed, so a partial file is never mistaken for a full one.
 */
export async function createBackup({ fetcher = (u) => fetchJson(u), now = new Date(), appVersion, onProgress }: Options): Promise<CampaignBackup> {
  let done = 0;
  const results = await Promise.allSettled(
    BACKUP_ENDPOINTS.map(async ({ url }) => {
      const value = await fetcher(url);
      onProgress?.(++done, BACKUP_ENDPOINTS.length);
      return value;
    })
  );
  const failures: string[] = [];
  const data: Record<string, unknown> = {};
  results.forEach((r, i) => {
    const { key } = BACKUP_ENDPOINTS[i];
    if (r.status === "fulfilled") data[key] = r.value;
    else failures.push(`${key}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
  });
  if (failures.length > 0) {
    throw new Error(`Backup aborted — ${failures.length} dataset(s) could not be read:\n${failures.join("\n")}`);
  }
  return { exportedAt: now.toISOString(), appVersion, data };
}
