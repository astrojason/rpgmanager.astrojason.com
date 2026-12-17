"use client";

import Link from "next/link";
import type { EntityKind, EntityOptions } from "@/hooks/useEntityOptions";

const STYLES: Record<EntityKind, { href: (id: string) => string; className: string; prefix?: string }> = {
  npc: { href: (id) => `/admin/data/npcs?selected=${id}`, className: "is-ember" },
  pc: { href: () => "/admin/data/pcs", className: "" },
  location: { href: () => "/admin/data/locations", className: "is-arcane" },
  faction: { href: () => "/admin/data/factions", className: "bg-grim-arcane-bg border border-grim-arcane-border text-grim-arcane", prefix: "⚑ " },
  deity: { href: () => "/admin/data/deities", className: "bg-grim-gold-bg border border-grim-gold-border text-grim-gold", prefix: "✦ " },
};

interface TaggedChipsProps {
  label: string;
  tagged: Partial<Record<EntityKind, string[] | undefined>>;
  options: EntityOptions;
}

/** Links to everything a record is tagged with; renders nothing when it has no tags. */
export default function TaggedChips({ label, tagged, options }: TaggedChipsProps) {
  const entries = Object.entries(tagged) as Array<[EntityKind, string[] | undefined]>;
  if (!entries.some(([, ids]) => ids?.length)) return null;
  return (
    <div className="mb-4">
      <div className="grim-label mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {entries.flatMap(([kind, ids]) => (ids ?? []).map((id) => {
          const entity = options[kind].find((option) => option.id === id);
          if (!entity) return null;
          const { href, className, prefix } = STYLES[kind];
          return (
            <Link key={`${kind}-${id}`} href={href(id)} className={`grim-chip text-sm no-underline ${className}`}>
              {prefix}{entity.name}
            </Link>
          );
        }))}
      </div>
    </div>
  );
}
