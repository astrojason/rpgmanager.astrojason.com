"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import FactionChecklist from "@/components/admin/FactionChecklist";
import { fieldClass, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import ImageUploadField from "@/components/ImageUploadField";
import { toLinkEntities } from "@/hooks/useEntityOptions";
import type { Faction, PC } from "@/types/interfaces";
import type { usePcCrud } from "./usePcCrud";
import type { Player } from "./usePlayers";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "retired", label: "Retired" },
  { value: "deceased", label: "Deceased" },
];

interface PcFormProps {
  crud: ReturnType<typeof usePcCrud>;
  players: Player[];
  factions: Faction[];
}

export default function PcForm({ crud, players, factions }: PcFormProps) {
  const { formData, isCreating, selected } = crud;
  const set = (patch: Partial<PC>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const linkEntities = toLinkEntities({
    pc: crud.items.map((p) => ({ id: String(p.id), name: p.name })),
    faction: factions.map((f) => ({ id: String(f.id), name: f.name })),
  }, ["pc", "faction"]);
  const image = (key: "image" | "gif", label: string, placeholder: string) => (
    <div className="mb-4">
      <ImageUploadField label={label} folder="pcs" value={formData[key] || ""} onChange={(url) => set({ [key]: url })} placeholder={placeholder} inputClassName={fieldClass} />
    </div>
  );

  return (
    <FormPanel
      title={isCreating ? "New Character" : "Edit Character"}
      submitLabel={isCreating ? "Add Character" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
      extraAction={crud.isEditing && (
        <button type="button" className="grim-btn is-blood" onClick={() => crud.handleDelete(selected!)}>Delete</button>
      )}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />
        <TextField label="Nickname" value={formData.nickname} onChange={(nickname) => set({ nickname })} />
        <TextField label="Race *" value={formData.race} onChange={(race) => set({ race })} required />
        <TextField label="Class *" value={formData.class} onChange={(value) => set({ class: value })} required />
        <TextField label="Hometown *" value={formData.hometown} onChange={(hometown) => set({ hometown })} required />
        <SelectField label="Status" value={formData.status || "active"} onChange={(status) => set({ status })} options={STATUSES} />
      </div>

      <SelectField
        label="Assigned Player"
        value={formData.player}
        onChange={(player) => set({ player: player || null })}
        blank="No Player Assigned"
        options={players.map((p) => ({ value: p.uid, label: p.displayName || p.email }))}
      />

      <FactionChecklist factions={factions} selected={formData.factions} onChange={(ids) => set({ factions: ids })} />
      {image("image", "Character Image", "https://example.com/character.jpg")}
      {image("gif", "Character GIF", "https://example.com/character.gif")}
      <MarkdownField label="GM Notes" value={formData.gm_notes} onChange={(gm_notes) => set({ gm_notes })} rows={6} linkEntities={linkEntities} />
    </FormPanel>
  );
}
