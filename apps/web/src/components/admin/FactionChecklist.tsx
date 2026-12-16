"use client";

import type { Faction } from "@/types/interfaces";

interface FactionChecklistProps {
  factions: Faction[];
  selected: string[] | undefined;
  onChange: (ids: string[]) => void;
}

export default function FactionChecklist({ factions, selected = [], onChange }: FactionChecklistProps) {
  const toggle = (id: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    onChange(Array.from(next));
  };
  return (
    <div className="mb-4">
      <div className="grim-label mb-1.5">Factions</div>
      <div className="max-h-40 overflow-y-auto py-2.5 px-3.5 bg-grim-bg-3 border border-grim-line-2 grid grid-cols-2 gap-y-2 gap-x-4">
        {factions.map((f) => (
          <label key={f.id} className="inline-flex items-center gap-2 cursor-pointer font-body text-lg text-grim-ink-2">
            <input type="checkbox" checked={selected.includes(f.id)} onChange={(e) => toggle(f.id, e.target.checked)} />
            <span>{f.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export const factionName = (factions: Faction[], id: string) => factions.find((f) => f.id === id)?.name ?? id;
