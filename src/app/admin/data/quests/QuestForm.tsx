"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, MarkdownField, SelectField, TextField } from "@/components/admin/fields";
import EntityTagPicker from "@/components/EntityTagPicker";
import UserNotesEditor from "@/components/UserNotesEditor";
import { useAuthUser } from "@/hooks/useAuthUser";
import type { EntityOptions } from "@/hooks/useEntityOptions";
import type { AutoLinkEntity } from "@/utils/markdown";
import { getParentCandidates } from "@/utils/questHierarchy";
import { QUEST_STATUS_OPTIONS } from "@/utils/questStatus";
import type { Quest, UserNote } from "@/types/interfaces";
import type { useQuestCrud } from "./useQuestCrud";

/** Old quests stored notes as bare strings; the editor needs note objects. */
function editableNotes(notes: Quest["notes"] | undefined): UserNote[] {
  if (!notes) return [];
  if (typeof notes[0] !== "string") return notes as UserNote[];
  return (notes as string[]).map((content, index) => ({ id: `legacy-${index}`, content, timestamp: "", author: "Unknown" }));
}

interface QuestFormProps {
  crud: ReturnType<typeof useQuestCrud>;
  options: EntityOptions;
  linkEntities: AutoLinkEntity[];
}

export default function QuestForm({ crud, options, linkEntities }: QuestFormProps) {
  const user = useAuthUser();
  const { formData, isCreating } = crud;
  const set = (patch: Partial<Quest>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const parents = getParentCandidates(crud.items, String(formData.id ?? ""));

  return (
    <FormPanel
      title={isCreating ? "New Errand" : "Edit Errand"}
      submitLabel={isCreating ? "Create Errand" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <TextField label="Name *" value={formData.name} onChange={(name) => set({ name })} required />

      <div className="mb-5">
        <UserNotesEditor notes={editableNotes(formData.notes)} onChange={(notes) => set({ notes })} currentUser={user} linkEntities={linkEntities} />
      </div>

      <SelectField label="Status" value={formData.status || "active"} onChange={(status) => set({ status })} options={QUEST_STATUS_OPTIONS} />
      <SelectField
        label="Parent quest"
        value={formData.parent_id}
        blank="None (top-level quest)"
        options={parents.map((q) => ({ value: q.id, label: q.name }))}
        onChange={(id) => set({ parent_id: id || null, parent_hidden: id ? formData.parent_hidden : false })}
      />
      {formData.parent_id && (
        <Checkbox label="Hide parent link from players" checked={formData.parent_hidden} onChange={(parent_hidden) => set({ parent_hidden })} />
      )}

      <MarkdownField label="GM Notes" value={formData.gm_notes} onChange={(gm_notes) => set({ gm_notes })} linkEntities={linkEntities} />

      <EntityTagPicker
        npcs={options.npc}
        locations={options.location}
        factions={options.faction}
        deities={options.deity}
        selectedNpcs={formData.tagged_npcs ?? []}
        selectedLocations={formData.tagged_locations ?? []}
        selectedFactions={formData.tagged_factions ?? []}
        selectedDeities={formData.tagged_deities ?? []}
        onNpcsChange={(tagged_npcs) => set({ tagged_npcs })}
        onLocationsChange={(tagged_locations) => set({ tagged_locations })}
        onFactionsChange={(tagged_factions) => set({ tagged_factions })}
        onDeitiesChange={(tagged_deities) => set({ tagged_deities })}
      />
    </FormPanel>
  );
}
