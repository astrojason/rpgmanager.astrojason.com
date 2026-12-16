"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, fieldClass, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import EntityTagPicker from "@/components/EntityTagPicker";
import ImageUploadField from "@/components/ImageUploadField";
import { toLinkEntities, type EntityOptions } from "@/hooks/useEntityOptions";
import type { Item } from "@/types/interfaces";
import type { useItemCrud } from "./useItemCrud";

const CATEGORIES = ["Magic Item", "Artifact", "Stolen Journal", "Weapon", "Armor", "Consumable", "Other"];

export default function ItemForm({ crud, options }: { crud: ReturnType<typeof useItemCrud>; options: EntityOptions }) {
  const { formData, isCreating } = crud;
  const set = (patch: Partial<Item>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const linkEntities = toLinkEntities(options, ["npc", "pc", "location"]);
  const markdown = (key: "description" | "properties" | "gm_notes", label: string, rows: number) => (
    <MarkdownField label={label} value={formData[key]} onChange={(value) => set({ [key]: value })} rows={rows} linkEntities={linkEntities} />
  );

  return (
    <FormPanel
      title={isCreating ? "Catalogue New Relic" : "Amend the Record"}
      submitLabel={isCreating ? "Catalogue" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <div className="grid grid-cols-2 gap-x-4">
        <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />
        <SelectField label="Category" value={formData.category || "Magic Item"} onChange={(category) => set({ category })} options={CATEGORIES} />
        <TextField label="Pronunciation" value={formData.pronunciation} onChange={(pronunciation) => set({ pronunciation })} placeholder="e.g. VOID-stone" />
        <TextField label="Type Tag" value={formData.type_tag} onChange={(type_tag) => set({ type_tag })} placeholder="e.g. Wondrous Item, requires attunement" />
      </div>

      <div className="mb-4">
        <ImageUploadField label="Image" folder="items" value={formData.image || ""} onChange={(image) => set({ image })} inputClassName={fieldClass} placeholder="/images/items/example.png" />
      </div>

      {markdown("description", "Description", 5)}
      {markdown("properties", "Properties", 6)}
      {markdown("gm_notes", "GM Notes", 5)}

      <div className="mb-4">
        <div className="grim-label mb-1.5">Associations</div>
        <EntityTagPicker
          npcs={options.npc}
          pcs={options.pc}
          locations={options.location}
          selectedNpcs={formData.tagged_npcs ?? []}
          selectedPcs={formData.tagged_pcs ?? []}
          selectedLocations={formData.tagged_locations ?? []}
          onNpcsChange={(tagged_npcs) => set({ tagged_npcs })}
          onPcsChange={(tagged_pcs) => set({ tagged_pcs })}
          onLocationsChange={(tagged_locations) => set({ tagged_locations })}
        />
      </div>

      <Checkbox label="Hidden from players" checked={formData.hidden} onChange={(hidden) => set({ hidden })} />
    </FormPanel>
  );
}
