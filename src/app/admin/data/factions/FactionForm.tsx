"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, fieldClass, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import ImageUploadField from "@/components/ImageUploadField";
import { toLinkEntities } from "@/hooks/useEntityOptions";
import type { Faction } from "@/types/interfaces";
import type { useFactionCrud } from "./useFactionCrud";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "disbanded", label: "Disbanded" },
  { value: "dormant", label: "Dormant" },
  { value: "unknown", label: "Unknown" },
];

export default function FactionForm({ crud }: { crud: ReturnType<typeof useFactionCrud> }) {
  const { formData, isCreating, selected } = crud;
  const set = (patch: Partial<Faction>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const linkEntities = toLinkEntities({ faction: crud.items.map((f) => ({ id: String(f.id), name: f.name })) }, ["faction"]);
  const markdown = (key: "description" | "goals" | "background" | "gm_notes", label: string, rows: number) => (
    <MarkdownField label={label} value={formData[key]} onChange={(value) => set({ [key]: value })} rows={rows} linkEntities={linkEntities} />
  );

  return (
    <FormPanel
      title={isCreating ? "Raise New Banner" : "Amend the Record"}
      submitLabel={isCreating ? "Raise Banner" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
      extraAction={crud.isEditing && (
        <button type="button" className="grim-btn is-blood" onClick={() => crud.handleDelete(selected!)}>Destroy</button>
      )}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />
        <TextField label="Pronunciation" value={formData.pronunciation} onChange={(pronunciation) => set({ pronunciation })} placeholder="e.g., STORM-seek-ers" />
      </div>
      <div className="grid grid-cols-3 gap-x-4">
        <TextField label="Type *" value={formData.type} onChange={(type) => set({ type })} placeholder="e.g., Guild, Organization, Military" required />
        <TextField label="Location *" value={formData.location} onChange={(location) => set({ location })} required />
        <SelectField label="Status" value={formData.status || "active"} onChange={(status) => set({ status })} options={STATUSES} />
      </div>

      {markdown("description", "Description *", 6)}
      {markdown("goals", "Goals *", 4)}
      {markdown("background", "Background", 4)}
      {markdown("gm_notes", "GM Notes", 4)}

      <div className="mb-6">
        <ImageUploadField label="Image" folder="factions" value={formData.image || ""} onChange={(image) => set({ image })} inputClassName={fieldClass} placeholder="https://example.com/faction-logo.jpg" />
      </div>

      <Checkbox label="Hidden from players" checked={formData.hidden} onChange={(hidden) => set({ hidden })} />
    </FormPanel>
  );
}
