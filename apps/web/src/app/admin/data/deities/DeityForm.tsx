"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, fieldClass, Field, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import EntityTagPicker from "@/components/EntityTagPicker";
import ImageUploadField from "@/components/ImageUploadField";
import UserNotesEditor from "@/components/UserNotesEditor";
import { useAuthUser } from "@/hooks/useAuthUser";
import type { EntityOptions } from "@/hooks/useEntityOptions";
import type { AutoLinkEntity } from "@/utils/markdown";
import type { Deity, UserNote } from "@/types/interfaces";
import type { useDeityCrud } from "./useDeityCrud";

const ALIGNMENTS = [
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

interface DeityFormProps {
  crud: ReturnType<typeof useDeityCrud>;
  options: EntityOptions;
  linkEntities: AutoLinkEntity[];
}

export default function DeityForm({ crud, options, linkEntities }: DeityFormProps) {
  const user = useAuthUser();
  const { formData: form, isCreating } = crud;
  const set = (patch: Partial<Deity>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const markdown = (key: "description" | "church" | "garments" | "tenets" | "lore" | "gm_notes", label: string, rows: number) => (
    <MarkdownField label={label} value={form[key]} onChange={(value) => set({ [key]: value })} rows={rows} linkEntities={linkEntities} />
  );

  return (
    <FormPanel
      title={isCreating ? "New Deity" : "Edit Deity"}
      submitLabel={isCreating ? "Create Deity" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Name *" value={form.name} onChange={(name) => set({ name })} required />
        <TextField label="Pronunciation" value={form.pronunciation} onChange={(pronunciation) => set({ pronunciation })} placeholder="e.g. sel-oo-NAY" />
        <TextField label="Domain" value={form.domain} onChange={(domain) => set({ domain })} placeholder="e.g. War, Storms, Death" />
        <SelectField label="Alignment" value={form.alignment} onChange={(alignment) => set({ alignment })} options={ALIGNMENTS} blank="— Unknown —" />
        <SelectField label="Status" value={form.status || "active"} onChange={(status) => set({ status })} options={STATUSES} />
        <div className="mb-4">
          <ImageUploadField label="Image" folder="deities" value={form.image || ""} onChange={(image) => set({ image })} inputClassName={fieldClass} />
        </div>
      </div>

      {markdown("description", "Description", 4)}
      <TextField label="Symbol" value={form.symbol} onChange={(symbol) => set({ symbol })} placeholder="e.g. An open eye above a flame" />
      {markdown("church", "Church", 3)}
      {markdown("garments", "Garments", 3)}
      {markdown("tenets", "Tenets", 4)}
      {markdown("lore", "Lore", 5)}

      <Field label="Notable Followers">
        <EntityTagPicker
          npcs={options.npc}
          pcs={options.pc}
          selectedNpcs={form.follower_npcs ?? []}
          selectedPcs={form.follower_pcs ?? []}
          onNpcsChange={(follower_npcs) => set({ follower_npcs })}
          onPcsChange={(follower_pcs) => set({ follower_pcs })}
        />
      </Field>

      {markdown("gm_notes", "GM Notes", 4)}

      <div className="mb-5">
        <UserNotesEditor notes={(form.notes as UserNote[]) ?? []} onChange={(notes) => set({ notes })} currentUser={user} linkEntities={linkEntities} />
      </div>

      <Checkbox label="Hidden from players" checked={form.hidden} onChange={(hidden) => set({ hidden })} />
    </FormPanel>
  );
}
