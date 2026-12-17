"use client";

import type { ReactNode } from "react";
import UserNotesEditor from "@/components/UserNotesEditor";
import type { LinkEntity } from "@/components/EntityLinkPicker";
import type { NPC } from "@/types/interfaces";
import FormModal from "./FormModal";
import { ModalCheckbox, ModalInput, ModalMarkdown, ModalSelect } from "./formFields";

const GENDERS = [{ value: "", label: "Select Gender" }, "Male", "Female", "Non-binary", "Other"];
const STATUSES = ["Alive", "Deceased", "Unknown"];

const TEXT_FIELDS = [
  ["name", "Name"],
  ["aka", "AKA / Alias"],
  ["pronunciation", "Pronunciation"],
  ["race", "Race"],
  ["location", "Location"],
  ["display_name", "Display Name (when name hidden)"],
  ["image", "Image URL"],
] as const;

interface NpcFormModalProps {
  title: string;
  submitLabel: string;
  value: Partial<NPC>;
  onChange: (value: Partial<NPC>) => void;
  linkEntities: LinkEntity[];
  userId: React.ComponentProps<typeof UserNotesEditor>["currentUser"];
  isAdmin: boolean;
  error: string | null;
  onDismissError: () => void;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  /** Extra fields below the shared ones. */
  children?: ReactNode;
}

export default function NpcFormModal(props: NpcFormModalProps) {
  const { value, linkEntities } = props;
  const set = (patch: Partial<NPC>) => props.onChange({ ...value, ...patch });
  const markdown = (key: "description" | "background" | "roleplaying_notes", label: string, rows: number) => (
    <ModalMarkdown label={label} value={value[key]} onChange={(text) => set({ [key]: text })} rows={rows} linkEntities={linkEntities} />
  );

  return (
    <FormModal title={props.title} submitLabel={props.submitLabel} error={props.error} onDismissError={props.onDismissError} onSubmit={props.onSubmit} onClose={props.onClose}>
      <div className="grid grid-cols-2 gap-3">
        {TEXT_FIELDS.map(([key, label]) => (
          <ModalInput key={key} label={label} value={value[key] as string | undefined} onChange={(text) => set({ [key]: text })} full={key === "image" || key === "display_name"} />
        ))}
        <ModalSelect label="Gender" value={value.gender} onChange={(gender) => set({ gender })} options={GENDERS} />
        <ModalSelect label="Status" value={value.status || "Alive"} onChange={(status) => set({ status: status as NPC["status"] })} options={STATUSES} />
      </div>
      {markdown("description", "Description", 4)}
      {markdown("background", "Background", 5)}
      {markdown("roleplaying_notes", "Roleplaying Notes", 4)}
      <div>
        <UserNotesEditor notes={value.notes || []} onChange={(notes) => set({ notes })} currentUser={props.userId} isAdmin={props.isAdmin} className="mt-2" linkEntities={linkEntities} />
      </div>
      <div className="flex gap-5">
        <ModalCheckbox label="Hidden from players" checked={value.hidden} onChange={(hidden) => set({ hidden })} />
        <ModalCheckbox label="Name hidden" checked={value.nameHidden} onChange={(nameHidden) => set({ nameHidden })} />
      </div>
      {props.children}
    </FormModal>
  );
}
