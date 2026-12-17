"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/utils/fetchJson";
import { flattenLocations } from "@/utils/locations";
import type { Faction, Location, NPC, PC } from "@/types/interfaces";

export interface EntityOption { id: string; name: string; }
export type EntityKind = "npc" | "pc" | "location" | "faction" | "deity";
export type EntityOptions = Record<EntityKind, EntityOption[]>;

const PATHS: Record<EntityKind, string> = { npc: "npcs", pc: "pcs", location: "locations", faction: "factions", deity: "deities" };

function useEntityList<T>(kind: EntityKind, kinds: EntityKind[]) {
  const url = `/api/data/${PATHS[kind]}`;
  return useQuery<T[]>({ queryKey: [url], queryFn: () => fetchJson<T[]>(url), enabled: kinds.includes(kind) });
}

const byName = (rows: { id: string; name: string }[] = []): EntityOption[] =>
  rows.map((row) => ({ id: String(row.id), name: row.name }));

function npcOptions(npcs: NPC[] = [], hideHidden: boolean): EntityOption[] {
  return npcs
    .filter((n) => !(hideHidden && n.hidden))
    .map((n) => ({ id: String(n.id), name: n.name || n.display_name || n.aka || String(n.id) }));
}

/** Sub-locations are labelled "Parent · Child". */
function locationOptions(locations: Location[] = []): EntityOption[] {
  const parents: string[] = [];
  return flattenLocations(locations).map(({ location, depth }) => {
    parents[depth] = location.name;
    return { id: String(location.id), name: depth === 0 ? location.name : `${parents[depth - 1]} · ${location.name}` };
  });
}

/**
 * The pickable entities behind tag pickers, chips and auto-links. Only the requested kinds are
 * fetched; a failed load is returned as `error` for the page to show.
 */
export function useEntityOptions(kinds: EntityKind[], { hideHiddenNpcs = false } = {}) {
  const npc = useEntityList<NPC>("npc", kinds);
  const pc = useEntityList<PC>("pc", kinds);
  const location = useEntityList<Location>("location", kinds);
  const faction = useEntityList<Faction>("faction", kinds);
  const deity = useEntityList<{ id: string; name: string }>("deity", kinds);

  const options = useMemo<EntityOptions>(() => ({
    npc: npcOptions(npc.data, hideHiddenNpcs),
    pc: byName(pc.data),
    location: locationOptions(location.data),
    faction: byName(faction.data),
    deity: byName(deity.data),
  }), [npc.data, pc.data, location.data, faction.data, deity.data, hideHiddenNpcs]);

  const failed = [npc, pc, location, faction, deity].find((query) => query.error);
  return { options, error: failed?.error?.message ?? "" };
}

/** Auto-link targets for markdown editors, one list per requested kind, in the order given. */
export function toLinkEntities(options: Partial<EntityOptions>, kinds: EntityKind[]) {
  return kinds.flatMap((kind) =>
    (options[kind] ?? []).map(({ id, name }) => ({ id, name, type: kind, url: `/campaign/${PATHS[kind]}/${id}` })));
}
