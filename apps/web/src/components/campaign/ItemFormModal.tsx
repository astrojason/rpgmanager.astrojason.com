"use client";

import type { ComponentProps, ReactNode } from "react";
import type { LinkEntity } from "@/components/EntityLinkPicker";
import type { Item } from "@/types/interfaces";
import FormModal from "./FormModal";
import { ModalCheckbox, ModalInput, ModalMarkdown, ModalSelect } from "./formFields";

const CATEGORIES = ["Magic Item", "Artifact", "Stolen Journal", "Weapon", "Armor", "Consumable", "Other"];

type ItemFormModalProps = Omit<ComponentProps<typeof FormModal>, "children"> & {
  value: Partial<Item>;
  onChange: (value: Partial<Item>) => void;
  linkEntities: LinkEntity[];
  /** Extra fields between the GM notes and the hidden checkbox. */
  children?: ReactNode;
};

export default function ItemFormModal({ value, onChange, linkEntities, children, ...modal }: ItemFormModalProps) {
  const set = (patch: Partial<Item>) => onChange({ ...value, ...patch });
  const markdown = (key: "description" | "properties" | "gm_notes", label: string, rows: number) => (
    <ModalMarkdown label={label} value={value[key]} onChange={(text) => set({ [key]: text })} rows={rows} linkEntities={linkEntities} />
  );
  return (
    <FormModal {...modal}>
      <div className="grid grid-cols-2 gap-3">
        <ModalInput label="Name" value={value.name} onChange={(name) => set({ name })} />
        <ModalInput label="Pronunciation" value={value.pronunciation} onChange={(pronunciation) => set({ pronunciation })} />
        <ModalInput label="Type Tag (e.g. Wondrous Item, requires attunement)" value={value.type_tag} onChange={(type_tag) => set({ type_tag })} full />
        <ModalInput label="Image URL" value={value.image} onChange={(image) => set({ image })} full />
        <ModalSelect label="Category" value={value.category || "Magic Item"} onChange={(category) => set({ category })} options={CATEGORIES} />
      </div>
      {markdown("description", "Description", 4)}
      {markdown("properties", "Properties", 5)}
      {markdown("gm_notes", "GM Notes", 4)}
      {children}
      <ModalCheckbox label="Hidden from players" checked={value.hidden} onChange={(hidden) => set({ hidden })} />
    </FormModal>
  );
}
