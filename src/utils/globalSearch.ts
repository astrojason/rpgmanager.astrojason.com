import type { Deity, Faction, Item, Location, NPC, PC, Quest, SessionRecap } from "@/types/interfaces";

export type SearchKind = "NPC" | "PC" | "Location" | "Quest" | "Item" | "Faction" | "Deity" | "Lore" | "Recap";

export interface SearchHit {
  kind: SearchKind;
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}

interface LoreLike { id: string; title: string; category?: string; content?: string }

export interface SearchSources {
  npcs?: NPC[];
  pcs?: PC[];
  locations?: Location[];
  quests?: Quest[];
  items?: Item[];
  factions?: Faction[];
  deities?: Deity[];
  lore?: LoreLike[];
  recaps?: SessionRecap[];
}

interface Candidate extends SearchHit {
  /** Extra text searched after the title (aliases, descriptions). Weaker matches. */
  secondary: string[];
}

function candidates(src: SearchSources): Candidate[] {
  const out: Candidate[] = [];
  for (const n of src.npcs ?? []) {
    // The server already strips the real name for hidden NPCs; fall back to the public names.
    const title = n.name || n.display_name || n.aka || "Unknown";
    out.push({ kind: "NPC", id: n.id, title, subtitle: [n.race, n.status].filter(Boolean).join(" · "), href: `/campaign/npcs/${n.id}`, secondary: [n.display_name, n.aka, n.description, n.location].filter(Boolean) as string[] });
  }
  for (const p of src.pcs ?? []) {
    out.push({ kind: "PC", id: p.id, title: p.name, subtitle: [p.race, p.class].filter(Boolean).join(" · "), href: `/campaign/pcs/${p.id}`, secondary: [p.nickname, p.hometown].filter(Boolean) as string[] });
  }
  for (const l of src.locations ?? []) {
    out.push({ kind: "Location", id: l.id, title: l.name, subtitle: l.teaser, href: `/campaign/locations/${l.id}`, secondary: [l.teaser, l.detail].filter(Boolean) });
  }
  for (const q of src.quests ?? []) {
    out.push({ kind: "Quest", id: q.id, title: q.name, subtitle: q.status, href: `/campaign/quests/${q.id}`, secondary: [] });
  }
  for (const i of src.items ?? []) {
    out.push({ kind: "Item", id: i.id, title: i.name, subtitle: i.category, href: `/campaign/items/${i.id}`, secondary: [i.description].filter(Boolean) as string[] });
  }
  for (const f of src.factions ?? []) {
    out.push({ kind: "Faction", id: f.id, title: f.name, subtitle: f.status, href: `/campaign/factions/${f.id}`, secondary: [f.description].filter(Boolean) as string[] });
  }
  for (const d of src.deities ?? []) {
    out.push({ kind: "Deity", id: d.id, title: d.name, href: `/campaign/deities/${d.id}`, secondary: [d.description].filter(Boolean) as string[] });
  }
  for (const l of src.lore ?? []) {
    // Lore has no detail page; it opens on the lore list.
    out.push({ kind: "Lore", id: l.id, title: l.title, subtitle: l.category, href: "/campaign/lore", secondary: [l.content].filter(Boolean) as string[] });
  }
  for (const r of src.recaps ?? []) {
    if (!r.id) continue;
    out.push({ kind: "Recap", id: r.id, title: r.title, subtitle: r.session_number != null ? `Session ${r.session_number}` : r.date, href: `/campaign/recaps/${r.id}`, secondary: [r.recap].filter(Boolean) as string[] });
  }
  return out;
}

/** Lower is better. null = no match. */
function score(c: Candidate, q: string): number | null {
  const title = c.title.toLowerCase();
  if (title.startsWith(q)) return 0;
  if (title.split(/[\s\-—:,'"]+/).some(w => w.startsWith(q))) return 1;
  if (title.includes(q)) return 2;
  if (c.secondary.some(s => s.toLowerCase().includes(q))) return 3;
  return null;
}

export function searchEntities(src: SearchSources, query: string, limit = 30): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const scored: { c: Candidate; s: number; i: number }[] = [];
  candidates(src).forEach((c, i) => {
    const s = score(c, q);
    if (s !== null) scored.push({ c, s, i });
  });
  scored.sort((a, b) => a.s - b.s || a.i - b.i);
  return scored.slice(0, limit).map(({ c }) => ({ kind: c.kind, id: c.id, title: c.title, subtitle: c.subtitle, href: c.href }));
}
