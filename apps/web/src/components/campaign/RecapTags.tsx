"use client";

import Link from "next/link";
import EntityTagPicker from "@/components/EntityTagPicker";
import type { Recap, RecapEntities } from "./recapEntities";

interface PickerProps {
  value: Partial<Recap>;
  onChange: (value: Partial<Recap>) => void;
  entities: RecapEntities;
}

export function RecapTagPicker({ value, onChange, entities }: PickerProps) {
  const set = (patch: Partial<Recap>) => onChange({ ...value, ...patch });
  return (
    <EntityTagPicker
      npcs={entities.npcs}
      locations={entities.locations}
      quests={entities.quests}
      items={entities.items}
      factions={entities.factions}
      deities={entities.deities}
      selectedNpcs={value.tagged_npcs ?? []}
      selectedLocations={value.tagged_locations ?? []}
      selectedQuests={value.tagged_quests ?? []}
      selectedItems={value.tagged_items ?? []}
      selectedFactions={value.tagged_factions ?? []}
      selectedDeities={value.tagged_deities ?? []}
      onNpcsChange={(tagged_npcs) => set({ tagged_npcs })}
      onLocationsChange={(tagged_locations) => set({ tagged_locations })}
      onQuestsChange={(tagged_quests) => set({ tagged_quests })}
      onItemsChange={(tagged_items) => set({ tagged_items })}
      onFactionsChange={(tagged_factions) => set({ tagged_factions })}
      onDeitiesChange={(tagged_deities) => set({ tagged_deities })}
    />
  );
}

interface TagEntity {
  id: string;
  name: string;
  hidden?: boolean;
  nameHidden?: boolean;
}

const GROUPS = [
  { key: "tagged_npcs", list: "npcs", path: "npcs", className: "is-ember" },
  { key: "tagged_locations", list: "locations", path: "locations", className: "is-arcane" },
  { key: "tagged_quests", list: "quests", path: "quests", className: "is-faction" },
  { key: "tagged_items", list: "items", path: "items", className: "bg-grim-moss/18 border border-grim-moss/45 text-grim-moss", prefix: "⚔ " },
  { key: "tagged_factions", list: "factions", path: "factions", className: "bg-grim-arcane-bg border border-grim-arcane-border text-grim-arcane", prefix: "⚑ " },
  { key: "tagged_deities", list: "deities", path: "deities", className: "bg-grim-gold-bg border border-grim-gold-border text-grim-gold", prefix: "✦ " },
] as const;

/** Links to everything the recap is tagged with; hidden records only show to admins. */
export function RecapTaggedChips({ recap, entities, isAdmin }: { recap: Recap; entities: RecapEntities; isAdmin: boolean }) {
  if (!GROUPS.some(({ key }) => recap[key]?.length)) return null;
  return (
    <div className="mt-5 pt-4 border-t border-dashed border-grim-line">
      <div className="grim-label mb-2">Souls, Places, Errands, Relics, Banners &amp; Divinities</div>
      <div className="flex flex-wrap gap-1.5">
        {GROUPS.flatMap((group) => (recap[group.key] ?? []).map((id) => {
          const entity = (entities[group.list] as TagEntity[]).find((x) => x.id === id);
          if (!entity || (entity.hidden && !isAdmin)) return null;
          return (
            <Link key={`${group.key}-${id}`} href={`/campaign/${group.path}/${id}`} className={`grim-chip text-sm no-underline inline-flex items-center gap-1.25 ${group.className}`}>
              {"prefix" in group && group.prefix}{entity.name}
              {entity.hidden && <span className="text-xs opacity-75">(hidden)</span>}
              {entity.nameHidden && isAdmin && <span className="text-xs opacity-75">(name hidden)</span>}
            </Link>
          );
        }))}
      </div>
    </div>
  );
}
