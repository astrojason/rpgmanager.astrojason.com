import type { Quest } from '@/types/interfaces';

export function getChildQuests(quests: Quest[], questId: string): Quest[] {
  return quests.filter(q => q.parent_id != null && String(q.parent_id) === String(questId));
}

export function getParentQuest(quests: Quest[], quest: Quest): Quest | null {
  if (quest.parent_id == null) return null;
  return quests.find(q => String(q.id) === String(quest.parent_id)) ?? null;
}

/** Quests that may be chosen as the parent of `questId`: everything except itself and its descendants. */
export function getParentCandidates(quests: Quest[], questId: string): Quest[] {
  const excluded = new Set<string>([String(questId)]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const q of quests) {
      if (q.parent_id != null && excluded.has(String(q.parent_id)) && !excluded.has(String(q.id))) {
        excluded.add(String(q.id));
        grew = true;
      }
    }
  }
  return quests.filter(q => !excluded.has(String(q.id)));
}

/**
 * Orders quests so each child sits directly beneath its parent, with its nesting depth.
 * A quest whose parent isn't in `quests` (filtered out, or hidden from the viewer) is top-level.
 * Input order is preserved among siblings. Every quest appears exactly once, even if the data has a cycle.
 */
export function orderQuestsByHierarchy(quests: Quest[]): { quest: Quest; depth: number }[] {
  const ids = new Set(quests.map(q => String(q.id)));
  const childrenOf = new Map<string, Quest[]>();
  const roots: Quest[] = [];
  for (const q of quests) {
    const parent = q.parent_id != null ? String(q.parent_id) : null;
    if (parent !== null && ids.has(parent) && parent !== String(q.id)) {
      childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), q]);
    } else {
      roots.push(q);
    }
  }
  const out: { quest: Quest; depth: number }[] = [];
  const seen = new Set<string>();
  const visit = (q: Quest, depth: number) => {
    if (seen.has(String(q.id))) return;
    seen.add(String(q.id));
    out.push({ quest: q, depth });
    for (const c of childrenOf.get(String(q.id)) ?? []) visit(c, depth + 1);
  };
  roots.forEach(r => visit(r, 0));
  // Anything left over is part of a cycle: surface it rather than dropping it.
  quests.forEach(q => visit(q, 0));
  return out;
}
