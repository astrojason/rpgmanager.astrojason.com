"use client";

import { useMemo } from "react";
import { useRecords } from "@/hooks/useRecords";
import type { Deity, Faction, Item, Location, NPC, PC, SessionRecap } from "@/types/interfaces";
import type { AutoLinkEntity } from "@/utils/markdown";

export function useNpcDetail(id: string, dmMode: boolean) {
  const { data: allNpcs = [], isPending: loading } = useRecords<NPC>("/api/data/npcs");
  const { data: factionData = [] } = useRecords<Faction>("/api/data/factions");
  const { data: allRecaps = [] } = useRecords<SessionRecap>("/api/data/session-recaps");
  const { data: allDeities = [] } = useRecords<Deity>("/api/data/deities");
  const { data: pcs = [] } = useRecords<PC>("/api/data/pcs");
  const { data: locations = [] } = useRecords<Location>("/api/data/locations");
  const { data: items = [] } = useRecords<Item>("/api/data/items");

  const npc = useMemo(() => allNpcs.find((n: NPC) => String(n.id) === id) ?? null, [allNpcs, id]);
  const notFound = !loading && !npc;
  const appearances = useMemo(() =>
    allRecaps.filter(r => (r.tagged_npcs ?? []).includes(id)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [allRecaps, id]
  );
  const deities = useMemo(() => allDeities.filter(d => (d.follower_npcs ?? []).includes(id) && (!d.hidden || dmMode)), [allDeities, id, dmMode]);

  const getFactionName = (factionId: string) => {
    const faction = factionData.find((f) => f.id === factionId);
    return faction ? faction.name : factionId;
  };


  const autoLinkEntities: AutoLinkEntity[] = [
    ...allNpcs.filter(n => String(n.id) !== id).map(n => ({ id: String(n.id), name: n.name || n.aka || "", aliases: n.aka ? [n.aka] : [], url: `/campaign/npcs/${n.id}`, type: 'npc' as const })),
    ...factionData.map(f => ({ id: String(f.id), name: f.name, url: `/campaign/factions/${f.id}`, type: 'faction' as const })),
    ...pcs.map(p => ({ id: String(p.id), name: p.name, url: `/campaign/pcs/${p.id}`, type: 'pc' as const })),
    ...allDeities.map(d => ({ id: String(d.id), name: d.name, url: `/campaign/deities/${d.id}`, type: 'deity' as const })),
    ...locations.map(l => ({ id: String(l.id), name: l.name, url: `/campaign/locations/${l.id}`, type: 'location' as const })),
    ...items.map(it => ({ id: String(it.id), name: it.name, url: `/campaign/items/${it.id}`, type: 'item' as const })),
  ].filter(e => e.name);

  const linkEntities = [
    ...pcs.map(p => ({ id: String(p.id), name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...factionData.map(f => ({ id: String(f.id), name: f.name, type: 'faction' as const, url: `/campaign/factions/${f.id}` })),
    ...allDeities.map(d => ({ id: String(d.id), name: d.name, type: 'deity' as const, url: `/campaign/deities/${d.id}` })),
  ];

  const linkableNpcs = allNpcs
    .filter(n => String(n.id) !== id)
    .map(n => ({ id: String(n.id), name: n.name || n.aka || n.display_name || `#${n.id}` }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

  return { npc, allNpcs, loading, notFound, appearances, deities, getFactionName, autoLinkEntities, linkEntities, linkableNpcs };
}
