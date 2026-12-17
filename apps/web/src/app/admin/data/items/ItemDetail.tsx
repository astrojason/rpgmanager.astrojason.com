"use client";

import { DetailPanel } from "@/components/admin/AdminPanels";
import { MarkdownSection } from "@/components/admin/fields";
import type { EntityOption, EntityOptions } from "@/hooks/useEntityOptions";
import type { Item } from "@/types/interfaces";

function Line({ label, value }: { label: string; value: string | undefined | null }) {
  if (!value) return null;
  return (
    <div>
      <span className="grim-label">{label} </span>
      <span className="font-body text-lg text-grim-ink-2">{value}</span>
    </div>
  );
}

const names = (ids: string[] | undefined, options: EntityOption[]) =>
  (ids ?? []).map((id) => options.find((option) => option.id === id)?.name || id).join(", ");

interface ItemDetailProps {
  item: Item;
  options: EntityOptions;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ItemDetail({ item, options, onEdit, onDelete }: ItemDetailProps) {
  return (
    <DetailPanel
      title={item.name}
      meta={
        <>
          {item.category && <span className="grim-chip">{item.category}</span>}
          {item.hidden && <span className="grim-chip is-blood">Hidden</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <div className="flex flex-col gap-2 mb-5">
        <Line label="Pronunciation" value={item.pronunciation} />
        <Line label="Type" value={item.type_tag} />
        <Line label="NPCs" value={names(item.tagged_npcs, options.npc)} />
        <Line label="PCs" value={names(item.tagged_pcs, options.pc)} />
        <Line label="Locations" value={names(item.tagged_locations, options.location)} />
      </div>
      <MarkdownSection title="Description" text={item.description} />
      <MarkdownSection title="Properties" text={item.properties} />
      <MarkdownSection title="★ GM Notes" text={item.gm_notes} />
    </DetailPanel>
  );
}
