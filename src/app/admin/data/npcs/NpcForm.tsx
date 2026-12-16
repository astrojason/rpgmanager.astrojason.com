"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import FactionChecklist from "@/components/admin/FactionChecklist";
import { Checkbox, fieldClass, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import ImageUploadField from "@/components/ImageUploadField";
import type { AutoLinkEntity } from "@/utils/markdown";
import type { Faction, NPC } from "@/types/interfaces";
import type { useNpcCrud } from "./useNpcCrud";

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "non-binary", label: "Non-binary" },
  { value: "other", label: "Other" },
];

const STATUSES = [
  { value: "alive", label: "Alive" },
  { value: "dead", label: "Dead" },
  { value: "missing", label: "Missing" },
  { value: "unknown", label: "Unknown" },
];

interface NpcFormProps {
  crud: ReturnType<typeof useNpcCrud>;
  factions: Faction[];
  linkEntities: AutoLinkEntity[];
}

export default function NpcForm({ crud, factions, linkEntities }: NpcFormProps) {
  const { formData, isCreating } = crud;
  const set = (patch: Partial<NPC>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const markdown = (key: "description" | "background" | "roleplaying_notes" | "gm_notes", label: string) => (
    <MarkdownField label={label} value={formData[key]} onChange={(value) => set({ [key]: value })} rows={6} linkEntities={linkEntities} />
  );

  return (
    <FormPanel
      title={isCreating ? "Inscribe a New Soul" : "Amend the Record"}
      submitLabel={isCreating ? "Inscribe Soul" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />
        <TextField label="Also Known As" value={typeof formData.aka === "string" ? formData.aka : ""} onChange={(aka) => set({ aka })} />
      </div>
      <TextField label="Display Name (shown when name is hidden)" value={formData.display_name} onChange={(display_name) => set({ display_name })} placeholder="Public-facing name" />
      <div className="grid grid-cols-3 gap-x-4">
        <TextField label="Race *" value={formData.race} onChange={(race) => set({ race })} required />
        <SelectField label="Gender" value={formData.gender} onChange={(gender) => set({ gender })} options={GENDERS} blank="Select gender" />
        <SelectField label="Status" value={formData.status || "alive"} onChange={(status) => set({ status })} options={STATUSES} />
      </div>

      <FactionChecklist factions={factions} selected={formData.factions} onChange={(ids) => set({ factions: ids })} />
      <TextField label="Location *" value={formData.location} onChange={(location) => set({ location })} required />
      <TextField label="Pronunciation" value={formData.pronunciation} onChange={(pronunciation) => set({ pronunciation })} placeholder="e.g., ah-LAIR-ah" />

      {markdown("description", "Description")}
      {markdown("background", "Background")}
      {markdown("roleplaying_notes", "Roleplaying Notes")}
      {markdown("gm_notes", "GM Notes")}

      <div className="mb-4">
        <ImageUploadField label="Image" folder="npcs" value={formData.image || ""} onChange={(image) => set({ image })} inputClassName={fieldClass} placeholder="/images/npcs/example.png" />
      </div>

      <div className="flex gap-6">
        <Checkbox label="Hidden from players" checked={formData.hidden} onChange={(hidden) => set({ hidden })} />
        <Checkbox label="Name hidden" checked={formData.nameHidden} onChange={(nameHidden) => set({ nameHidden })} />
      </div>
    </FormPanel>
  );
}
