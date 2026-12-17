"use client";

import { useState } from "react";

interface EntityItem {
  id: string;
  name: string;
}

interface EntityTagPickerProps {
  npcs: EntityItem[];
  locations?: EntityItem[];
  quests?: EntityItem[];
  items?: EntityItem[];
  factions?: EntityItem[];
  deities?: EntityItem[];
  pcs?: EntityItem[];
  selectedNpcs: string[];
  selectedLocations?: string[];
  selectedQuests?: string[];
  selectedItems?: string[];
  selectedFactions?: string[];
  selectedDeities?: string[];
  selectedPcs?: string[];
  onNpcsChange: (ids: string[]) => void;
  onLocationsChange?: (ids: string[]) => void;
  onQuestsChange?: (ids: string[]) => void;
  onItemsChange?: (ids: string[]) => void;
  onFactionsChange?: (ids: string[]) => void;
  onDeitiesChange?: (ids: string[]) => void;
  onPcsChange?: (ids: string[]) => void;
}

type Tab = "npcs" | "locations" | "quests" | "items" | "factions" | "deities" | "pcs";

interface Group {
  tab: Tab;
  label: string;
  emptyText: string;
  options: EntityItem[];
  selected: string[];
  onChange?: (ids: string[]) => void;
  chip: string;
  prefix?: string;
  checkbox: { className?: string; style?: React.CSSProperties };
  /** Overrides the class-based checked-row highlight with an inline colour. */
  rowTint?: string;
}

const MOSS_CHIP = "bg-grim-moss/18 border border-grim-moss/45 text-grim-moss";

/** Everything that differs between the kinds, in tab order. */
function buildGroups(p: EntityTagPickerProps): Group[] {
  const group = (tab: Tab, label: string, emptyText: string, options: EntityItem[] | undefined, selected: string[] | undefined,
    onChange: Group["onChange"], chip: string, checkbox: Group["checkbox"], prefix?: string): Group =>
    ({ tab, label, emptyText, options: options ?? [], selected: selected ?? [], onChange, chip, checkbox, prefix });
  const accent = (color: string) => ({ style: { accentColor: color } });
  return [
    group("npcs", "NPCs", "No NPCs found", p.npcs, p.selectedNpcs, p.onNpcsChange, "is-ember", { className: "accent-grim-ember" }),
    { ...group("locations", "Locations", "No locations found", p.locations, p.selectedLocations, p.onLocationsChange, "is-arcane", { className: "accent-grim-arcane" }), rowTint: "oklch(0.55 0.15 285 / 0.12)" },
    group("pcs", "PCs", "No PCs found", p.pcs, p.selectedPcs, p.onPcsChange, MOSS_CHIP, accent("var(--grim-moss)")),
    group("quests", "Quests", "No quests found", p.quests, p.selectedQuests, p.onQuestsChange, "is-faction", accent("var(--grim-gold)")),
    group("items", "Items", "No items found", p.items, p.selectedItems, p.onItemsChange, MOSS_CHIP, accent("var(--grim-moss)"), "⚔ "),
    group("factions", "Factions", "No factions found", p.factions, p.selectedFactions, p.onFactionsChange, "bg-grim-arcane-bg border border-grim-arcane-border text-grim-arcane", accent("var(--grim-arcane)"), "⚑ "),
    group("deities", "Deities", "No deities found", p.deities, p.selectedDeities, p.onDeitiesChange, "bg-grim-gold-bg border border-grim-gold-border text-grim-gold", accent("var(--grim-gold)"), "✦ "),
  ];
}

const toggled = (selected: string[], id: string) =>
  selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];

/** The current picks, each removable with a click. */
function SelectedChips({ groups }: { groups: Group[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 mb-2.5">
      {groups.flatMap((group) => group.selected.map((id) => {
        const entity = group.options.find((x) => x.id === id);
        if (!entity) return null;
        return (
          <span key={`${group.tab}-${id}`} className={`grim-chip text-sm cursor-pointer flex items-center gap-1 ${group.chip}`}
            onClick={() => group.onChange?.(toggled(group.selected, id))}>
            {group.prefix}{entity.name} ×
          </span>
        );
      }))}
    </div>
  );
}

function OptionList({ group, search }: { group: Group; search: string }) {
  const shown = group.options.filter((x) => x.name.toLowerCase().includes(search.toLowerCase()));
  if (!group.onChange) return null;
  if (shown.length === 0) return <div className="py-3 px-3.5 text-grim-ink-4 font-body text-lg">{group.emptyText}</div>;
  return shown.map((item) => {
    const checked = group.selected.includes(item.id);
    const highlight = checked && group.rowTint ? { style: { background: group.rowTint } } : {};
    // The selected tint replaces the stripe so it stays visible on every row.
    const highlightClass = !checked
      ? " odd:bg-gray-500/10 hover:bg-gray-500/20 transition-colors"
      : group.rowTint ? "" : " bg-grim-ember/12";
    return (
      <label key={item.id} className={`flex items-center gap-2.5 py-1.5 px-3.5 cursor-pointer${highlightClass}`} {...highlight}>
        <input type="checkbox" checked={checked} onChange={() => group.onChange?.(toggled(group.selected, item.id))} {...group.checkbox} />
        <span className="font-body text-lg text-grim-ink-2">{item.name}</span>
      </label>
    );
  });
}

export default function EntityTagPicker(props: EntityTagPickerProps) {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("npcs");

  const groups = buildGroups(props);
  const active = groups.find((group) => group.tab === activeTab)!;
  // NPCs always have a tab; the others only when there is something to pick and a way to save it.
  const tabs = groups.filter((group) => group.tab === "npcs" || (group.options.length > 0 && group.onChange));
  const totalSelected = groups.reduce((total, group) => total + group.selected.length, 0);

  return (
    <div>
      <div className="grim-label mb-2">
        Tagged Souls, Places, Errands, Relics, Banners &amp; Divinities
        {totalSelected > 0 && (
          <span className="grim-chip is-ember ml-2 text-sm py-0 px-2">
            {totalSelected}
          </span>
        )}
      </div>

      {totalSelected > 0 && <SelectedChips groups={groups} />}

      <div className="border border-grim-line-2 bg-grim-bg-3">
        <div className="flex flex-wrap border-b border-grim-line">
          {tabs.map((group) => {
            const isActive = activeTab === group.tab;
            return (
              <button key={group.tab} type="button" onClick={() => setActiveTab(group.tab)}
                className={`py-2 px-3.5 font-head text-sm tracking-wider-3 uppercase cursor-pointer border-none transition-colors duration-150 ${isActive ? "bg-grim-ember" : "bg-transparent"}`}
                style={{ color: isActive ? "oklch(0.98 0.02 80)" : "var(--grim-ink-3)" }}>
                {group.label} ({group.selected.length}/{group.options.length})
              </button>
            );
          })}
          <div className="flex-1" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter…"
            className="bg-transparent border-l border-grim-line text-grim-ink font-body text-base py-1.5 px-2.5 outline-none"
            style={{ width: 120 }}
          />
        </div>

        <div className="max-h-44 overflow-y-auto py-1.5 px-0">
          <OptionList group={active} search={search} />
        </div>
      </div>
    </div>
  );
}
