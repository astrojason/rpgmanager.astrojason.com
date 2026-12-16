"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarData, Deity, Faction, Item, Location, NPC } from "@/types/interfaces";
import { fetchJson } from "@/utils/fetchJson";

interface Entry {
  name: string;
  pronunciation?: string;
}

export interface Section {
  filter: string;
  glyph: string;
  title: string;
  items: Entry[];
}

const byName = (a: Entry, b: Entry) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

const pronounced = (rows: Array<Entry & { hidden?: boolean }>) =>
  rows.filter((row) => !row.hidden && row.pronunciation)
    .map((row) => ({ name: row.name, pronunciation: row.pronunciation }))
    .sort(byName);

const flattenLocations = (data: Location[]): Entry[] => data.flatMap((loc) => [
  { name: loc.name, pronunciation: loc.pronunciation },
  ...(Array.isArray(loc.locations) ? flattenLocations(loc.locations) : []),
]);

const visibleNpcs = (npcs: NPC[]) =>
  npcs.filter((npc) => !npc.hidden && !npc.nameHidden && !npc.hide_name)
    .map((npc) => ({ name: npc.name || npc.aka || "", pronunciation: npc.pronunciation || "" }))
    .sort(byName);

function useList<T>(url: string) {
  return useQuery<T>({ queryKey: [url], queryFn: () => fetchJson(url) });
}

/** Every section of the appendix, unfiltered. */
export function usePronunciations(): { loading: boolean; sections: Section[] } {
  const npcs = useList<NPC[]>("/api/data/npcs");
  const locations = useList<Location[]>("/api/data/locations");
  const factions = useList<Faction[]>("/api/data/factions");
  const items = useList<Item[]>("/api/data/items");
  const deities = useList<Deity[]>("/api/data/deities");
  const calendar = useList<CalendarData | null>("/api/data/calendar");

  return {
    loading: npcs.isPending,
    sections: [
      { filter: "npcs", glyph: "☥", title: "Souls & Strangers", items: visibleNpcs(npcs.data ?? []) },
      { filter: "locations", glyph: "✠", title: "Places of the Realm", items: flattenLocations(locations.data ?? []) },
      { filter: "factions", glyph: "⚑", title: "Banners & Orders", items: factions.data ?? [] },
      { filter: "items", glyph: "⚔", title: "Relics & Artefacts", items: pronounced(items.data ?? []) },
      { filter: "deities", glyph: "✦", title: "Divinities & Powers", items: pronounced(deities.data ?? []) },
      { filter: "months", glyph: "☽", title: "Months of the Realm", items: calendar.data?.static?.months ?? [] },
      { filter: "days", glyph: "✦", title: "Days of the Tenday", items: calendar.data?.static?.weekdays ?? [] },
    ],
  };
}

export function filterSections(sections: Section[], activeFilter: string, searchTerm: string): Section[] {
  const term = searchTerm.toLowerCase();
  const matches = (item: Entry) =>
    !searchTerm.trim() ||
    item.name.toLowerCase().includes(term) ||
    Boolean(item.pronunciation?.toLowerCase().includes(term));
  return sections
    .filter((section) => activeFilter === "all" || activeFilter === section.filter)
    .map((section) => ({ ...section, items: section.items.filter(matches) }))
    .filter((section) => section.items.length > 0);
}
