"use client";

import type { ComponentProps, ReactNode } from "react";
import type { LinkEntity } from "@/components/EntityLinkPicker";
import type { Deity } from "@/types/interfaces";
import FormModal from "./FormModal";
import { ModalCheckbox, ModalInput, ModalMarkdown, ModalSelect } from "./formFields";

export const ALIGNMENTS = [
  "Lawful Good", "Neutral Good", "Chaotic Good",
  "Lawful Neutral", "True Neutral", "Chaotic Neutral",
  "Lawful Evil", "Neutral Evil", "Chaotic Evil",
];

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "forgotten", label: "Forgotten" },
  { value: "dead", label: "Dead" },
  { value: "ascendant", label: "Ascendant" },
];

type DeityFormModalProps = Omit<ComponentProps<typeof FormModal>, "children"> & {
  value: Partial<Deity>;
  onChange: (value: Partial<Deity>) => void;
  linkEntities: LinkEntity[];
  /** Extra fields between the description and the GM notes. */
  children?: ReactNode;
};

export default function DeityFormModal({ value, onChange, linkEntities, children, ...modal }: DeityFormModalProps) {
  const set = (patch: Partial<Deity>) => onChange({ ...value, ...patch });
  return (
    <FormModal {...modal}>
      <div className="grid grid-cols-2 gap-3">
        <ModalInput label="Name" value={value.name} onChange={(name) => set({ name })} />
        <ModalInput label="Pronunciation" value={value.pronunciation} onChange={(pronunciation) => set({ pronunciation })} />
        <ModalInput label="Domain" value={value.domain} onChange={(domain) => set({ domain })} />
        <ModalInput label="Image URL" value={value.image} onChange={(image) => set({ image })} full />
        <ModalSelect label="Alignment" value={value.alignment} onChange={(alignment) => set({ alignment })} options={[{ value: "", label: "— Unknown —" }, ...ALIGNMENTS]} />
        <ModalSelect label="Status" value={value.status || "active"} onChange={(status) => set({ status })} options={STATUSES} />
      </div>
      <ModalMarkdown label="Description" value={value.description} onChange={(description) => set({ description })} rows={4} linkEntities={linkEntities} />
      {children}
      <ModalMarkdown label="GM Notes" value={value.gm_notes} onChange={(gm_notes) => set({ gm_notes })} rows={4} linkEntities={linkEntities} />
      <ModalCheckbox label="Hidden from players" checked={value.hidden} onChange={(hidden) => set({ hidden })} />
    </FormModal>
  );
}
