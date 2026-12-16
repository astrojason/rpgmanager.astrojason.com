"use client";

import { useMemo } from "react";
import { useRecords } from "@/hooks/useRecords";
import type { Item, NPC, PC, SessionRecap } from "@/types/interfaces";
import type { EntityItem } from "./parts";

export function useItemDetail(id: string, isStaff: boolean) {
  const { data: allItems = [], isPending: loading } = useRecords<Item>("/api/data/items");
  const { data: recaps = [] } = useRecords<SessionRecap>("/api/data/session-recaps");
  const { data: npcs = [] } = useRecords<NPC>("/api/data/npcs");
  const { data: pcs = [] } = useRecords<PC>("/api/data/pcs");
  const { data: rawLocs = [] } = useRecords<{ id: string; name: string; locations?: { id: string; name: string }[] }>("/api/data/locations");

  const item = useMemo(() => allItems.find(it => String(it.id) === id) ?? null, [allItems, id]);
  const notFound = !loading && !item;
  const locations = useMemo(() => {
    const flat: EntityItem[] = [];
    for (const loc of rawLocs) {
      flat.push({ id: String(loc.id), name: loc.name });
      for (const sub of loc.locations ?? []) flat.push({ id: String(sub.id), name: `${loc.name} · ${sub.name}` });
    }
    return flat;
  }, [rawLocs]);


  // Backlinks. All empty until the item has loaded.
  const linkedRecaps = recaps.filter(r => (r.tagged_items ?? []).includes(id));
  const linkedNpcs = npcs.filter(n => (item?.tagged_npcs ?? []).includes(String(n.id)) && (!n.hidden || isStaff));
  const linkedPcs = pcs.filter(p => (item?.tagged_pcs ?? []).includes(String(p.id)));
  const linkedLocations = locations.filter(l => (item?.tagged_locations ?? []).includes(l.id));

  const availableNpcs: EntityItem[] = npcs.map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id) }));
  const availablePcs: EntityItem[] = pcs.map(p => ({ id: String(p.id), name: p.name }));

  const linkEntities = [
    ...availableNpcs.map(n => ({ id: n.id, name: n.name, type: 'npc' as const, url: `/campaign/npcs/${n.id}` })),
    ...availablePcs.map(p => ({ id: p.id, name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...locations.map(l => ({ id: l.id, name: l.name, type: 'location' as const, url: `/campaign/locations/${l.id}` })),
  ];

  return { item, loading, notFound, locations, linkedRecaps, linkedNpcs, linkedPcs, linkedLocations, availableNpcs, availablePcs, linkEntities };
}
