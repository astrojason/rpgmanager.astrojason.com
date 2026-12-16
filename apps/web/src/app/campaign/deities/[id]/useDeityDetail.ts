"use client";

import { useMemo } from "react";
import { useRecords } from "@/hooks/useRecords";
import type { Deity, NPC, PC, Quest, SessionRecap } from "@/types/interfaces";

export function useDeityDetail(id: string) {
  const { data: allDeities = [], isPending: loading } = useRecords<Deity>("/api/data/deities");
  const { data: recaps = [] } = useRecords<SessionRecap>("/api/data/session-recaps");
  const { data: quests = [] } = useRecords<Quest>("/api/data/quests");
  const { data: npcs = [] } = useRecords<NPC>("/api/data/npcs");
  const { data: pcs = [] } = useRecords<PC>("/api/data/pcs");

  const deity = useMemo(() => allDeities.find(d => String(d.id) === id) ?? null, [allDeities, id]);
  const notFound = !loading && !deity;


  const linkedRecaps = recaps
    .filter(r => (r.tagged_deities ?? []).includes(id))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const linkedQuests = quests.filter(q => (q.tagged_deities ?? []).includes(id));

  const linkEntities = [
    ...npcs.map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id), type: 'npc' as const, url: `/campaign/npcs/${n.id}` })),
    ...pcs.map(p => ({ id: String(p.id), name: p.name, type: 'pc' as const, url: `/campaign/pcs/${p.id}` })),
    ...quests.map(q => ({ id: String(q.id), name: q.name, type: 'quest' as const, url: `/campaign/quests/${q.id}` })),
  ];

  return { deity, loading, notFound, npcs, pcs, linkedRecaps, linkedQuests, linkEntities };
}
