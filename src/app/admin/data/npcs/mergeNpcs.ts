import type { NPC } from "@/types/interfaces";

export const MERGE_FIELDS = [
  ["name", "Name"],
  ["aka", "AKA"],
  ["pronunciation", "Pronunciation"],
  ["race", "Race"],
  ["gender", "Gender"],
  ["location", "Location"],
  ["status", "Status"],
  ["description", "Description"],
  ["background", "Background"],
  ["roleplaying_notes", "Roleplaying Notes"],
  ["image", "Image URL"],
] as const;

export type MergeField = (typeof MERGE_FIELDS)[number][0];
export type Side = "left" | "right";

export interface MergeOptions {
  choices: Partial<Record<MergeField, Side>>;
  includeFactions: boolean;
  includeNotes: boolean;
}

/** Without an explicit choice the kept NPC wins, unless only the other one has a value. */
export function sideFor(keep: NPC, other: NPC, field: MergeField, choices: MergeOptions["choices"]): Side {
  return choices[field] ?? (!keep[field] && other[field] ? "right" : "left");
}

export function mergeNpcs(keep: NPC, other: NPC, options: MergeOptions): NPC {
  const chosen = Object.fromEntries(MERGE_FIELDS.map(([field]) =>
    [field, sideFor(keep, other, field, options.choices) === "left" ? keep[field] : other[field]]));
  const merged: NPC = { ...keep, ...chosen };
  merged.factions = Array.from(new Set([...(keep.factions ?? []), ...(options.includeFactions ? other.factions ?? [] : [])]));
  if (keep.notes || (options.includeNotes && other.notes)) {
    merged.notes = [...(keep.notes ?? []), ...(options.includeNotes ? other.notes ?? [] : [])];
  }
  return merged;
}
