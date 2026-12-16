"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/utils/fetchJson";
import type { UserNote } from "@/types/interfaces";

export interface Recap {
  date: string;
  title: string;
  recap: string;
  id?: string;
  author?: string;
  notes?: UserNote[];
  tagged_npcs?: string[];
  tagged_locations?: string[];
  tagged_quests?: string[];
  tagged_items?: string[];
  tagged_factions?: string[];
  tagged_deities?: string[];
}

type Named = { id: string; name: string; hidden?: boolean };
type RawNpc = { id: string; name?: string; display_name?: string; aka?: string; hidden?: boolean; nameHidden?: boolean };
type RawLocation = { id: string; name: string; locations?: { id: string; name: string }[] };
type RawPc = { id: string; name: string; nickname?: string };

function useList<T>(url: string): T[] {
  const { data } = useQuery<T[]>({ queryKey: [url], queryFn: () => fetchJson(url) });
  return useMemo(() => data ?? [], [data]);
}

const named = (rows: Named[]) => rows.map((r) => ({ id: String(r.id), name: r.name, hidden: r.hidden }));

const flatten = (locations: RawLocation[]) => locations.flatMap((loc) => [
  { id: String(loc.id), name: loc.name },
  ...(loc.locations ?? []).map((sub) => ({ id: String(sub.id), name: `${loc.name} · ${sub.name}` })),
]);

const linker = <T extends string>(type: T, path: string) => (row: { id: string; name: string }) =>
  ({ id: String(row.id), name: row.name, type, url: `/campaign/${path}/${row.id}` });

const toNpc = linker("npc", "npcs");
const toPc = linker("pc", "pcs");
const toLocation = linker("location", "locations");
const toQuest = linker("quest", "quests");
const toItem = linker("item", "items");
const toFaction = linker("faction", "factions");
const toDeity = linker("deity", "deities");

/** Everything a recap can be tagged with, and the link lists built from it. */
export function useRecapEntities(isAdmin: boolean) {
  const rawNpcs = useList<RawNpc>("/api/data/npcs");
  const rawLocations = useList<RawLocation>("/api/data/locations");
  const rawQuests = useList<Named>("/api/data/quests");
  const rawItems = useList<Named>("/api/data/items");
  const rawFactions = useList<Named>("/api/data/factions");
  const rawDeities = useList<Named>("/api/data/deities");
  const rawPcs = useList<RawPc>("/api/data/pcs");

  return useMemo(() => {
    const npcs = rawNpcs.map((n) => ({ id: String(n.id), name: n.name || n.display_name || String(n.id), hidden: n.hidden, nameHidden: n.nameHidden }));
    const locations = flatten(rawLocations);
    const quests = named(rawQuests);
    const items = named(rawItems);
    const factions = named(rawFactions);
    const deities = named(rawDeities.filter((d) => !d.hidden || isAdmin));
    const shownItems = items.filter((it) => !it.hidden);

    /** For the editor's "insert link" picker. */
    const linkEntities = [
      ...npcs.map(toNpc),
      ...locations.map(toLocation),
      ...quests.map(toQuest),
      ...shownItems.map(toItem),
      ...factions.map(toFaction),
      ...deities.map(toDeity),
      ...rawPcs.map(toPc),
    ];

    /** For turning names in the recap text into links; hidden NPC names must not leak. */
    const autoLinks = [
      ...rawNpcs.filter((n) => !n.hidden && !n.nameHidden && n.name).map((n) => ({
        ...toNpc({ id: n.id, name: n.name! }),
        aliases: n.aka ? n.aka.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
      })),
      ...locations.map(toLocation),
      ...shownItems.map(toItem),
      ...factions.map(toFaction),
      ...deities.map(toDeity),
      ...rawPcs.map((p) => ({ ...toPc(p), aliases: p.nickname ? [p.nickname] : undefined })),
    ];

    return { npcs, locations, quests, items, factions, deities, linkEntities, autoLinks };
  }, [rawNpcs, rawLocations, rawQuests, rawItems, rawFactions, rawDeities, rawPcs, isAdmin]);
}

export type RecapEntities = ReturnType<typeof useRecapEntities>;
