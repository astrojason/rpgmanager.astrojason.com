"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, fieldClass, MarkdownField, TextField } from "@/components/admin/fields";
import ImageUploadField from "@/components/ImageUploadField";
import { toLinkEntities } from "@/hooks/useEntityOptions";
import type { Location } from "@/types/interfaces";
import MapAreaEditor from "./MapAreaEditor";
import type { useLocationCrud } from "./useLocationCrud";

const RECT_FIELDS = [
  { key: "x", label: "X Position (%)" },
  { key: "y", label: "Y Position (%)" },
  { key: "width", label: "Width (%)" },
  { key: "height", label: "Height (%)" },
] as const;

const DEFAULT_RECT = { x: 0, y: 0, width: 20, height: 12 };

/** The map hover area: drag it on the image, or type the percentages. */
function MapFields({ formData, set }: { formData: Partial<Location>; set: (patch: Partial<Location>) => void }) {
  const rect = { ...DEFAULT_RECT };
  for (const { key } of RECT_FIELDS) {
    const value = formData[key];
    if (typeof value === "number") rect[key] = value;
  }
  return (
    <>
      {formData.mapImg && (
        <div className="border border-grim-line-2 p-4 mb-4">
          <div className="font-head text-base tracking-widest uppercase text-grim-ink-3 mb-2.5">Map Hover Area Editor</div>
          <MapAreaEditor imageUrl={formData.mapImg} {...rect} onChange={set} />
        </div>
      )}
      <div className="grid grid-cols-4 gap-x-3">
        {RECT_FIELDS.map(({ key, label }) => (
          <TextField key={key} label={label} type="number" min="0" max="100" step="0.1"
            value={formData[key] || ""} onChange={(value) => set({ [key]: parseFloat(value) || 0 })} />
        ))}
      </div>
    </>
  );
}

export default function LocationForm({ crud }: { crud: ReturnType<typeof useLocationCrud> }) {
  const { formData, isCreating, selected } = crud;
  const set = (patch: Partial<Location>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const linkEntities = toLinkEntities({ location: crud.items.map((l) => ({ id: String(l.id), name: l.name })) }, ["location"]);
  const remove = () => {
    crud.handleCancel();
    if (selected) crud.handleDelete(selected);
  };

  return (
    <FormPanel
      title={isCreating ? "Chart New Location" : "Edit Location"}
      submitLabel={isCreating ? "Chart Location" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
      extraAction={crud.isEditing && <button type="button" className="grim-btn is-blood" onClick={remove}>Delete</button>}
    >
      <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />
      <TextField label="Pronunciation" value={formData.pronunciation} onChange={(pronunciation) => set({ pronunciation })} placeholder="e.g., az-OR-ee-ahn" />
      <TextField label="Teaser *" value={formData.teaser} onChange={(teaser) => set({ teaser })} placeholder="Brief description" required />
      <MarkdownField label="Details *" value={formData.detail} onChange={(detail) => set({ detail })} rows={6} linkEntities={linkEntities} />
      <MarkdownField label="GM Notes" value={formData.gm_notes} onChange={(gm_notes) => set({ gm_notes })} linkEntities={linkEntities} />

      <div className="mb-4">
        <ImageUploadField label="Map Image" folder="maps" value={formData.mapImg || ""} onChange={(mapImg) => set({ mapImg })} inputClassName={fieldClass} placeholder="https://example.com/map.jpg" />
      </div>
      <MapFields formData={formData} set={set} />

      <Checkbox label="Hidden from players" checked={formData.hidden} onChange={(hidden) => set({ hidden })} />
    </FormPanel>
  );
}
