"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { DetailPanel, EmptyState, FormPanel } from "@/components/admin/AdminPanels";
import { MarkdownField, TextField } from "@/components/admin/fields";
import TaggedChips from "@/components/admin/TaggedChips";
import EntityTagPicker from "@/components/EntityTagPicker";
import { toLinkEntities, useEntityOptions, type EntityOptions } from "@/hooks/useEntityOptions";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import type { SessionRecap } from "@/types/interfaces";
import { recapKey, useRecapCrud } from "./useRecapCrud";

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

export default function RecapsManagementPage() {
  const crud = useRecapCrud();
  const { options, error } = useEntityOptions(["npc", "location"]);
  const term = crud.searchTerm.toLowerCase();
  const recaps = crud.items
    .filter((r) => [r.title, r.recap, r.date].some((text) => text?.toLowerCase().includes(term)))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (crud.loading) return <AdminLoading label="Consulting the chronicle…" />;

  return (
    <AdminPage
      {...crudPageProps(crud, error)}
      eyebrow="Behind the Screen · Chronicle"
      title="Session Recaps"
      subtitle="Chronicle the sessions — each night of peril, set down in ink."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ date: new Date().toISOString().split("T")[0], title: "", recap: "" })}>
          + Inscribe Recap
        </button>
      }
      listWidth={300}
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search recaps…" emptyText="No session recaps found" isEmpty={recaps.length === 0}>
          {recaps.map((recap) => {
            const selected = !!crud.selected && recapKey(crud.selected) === recapKey(recap);
            return (
              <AdminRow key={recapKey(recap)} selected={selected} onSelect={() => crud.handleView(recap)}
                actions={<RowActions onEdit={() => crud.handleEdit(recap)} onDelete={() => crud.handleDelete(recap)} />}>
                <RowTitle selected={selected}>{recap.title}</RowTitle>
                <RowMeta>{recap.date}</RowMeta>
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <RecapForm crud={crud} options={options} />
      ) : crud.selected ? (
        <RecapDetail recap={crud.selected} options={options} onEdit={() => crud.handleEdit(crud.selected!)} onDelete={() => crud.handleDelete(crud.selected!)} />
      ) : (
        <EmptyState icon="✎" title="No recap selected" text="Select a recap from the list to view, or inscribe a new one." />
      )}
    </AdminPage>
  );
}

function RecapForm({ crud, options }: { crud: ReturnType<typeof useRecapCrud>; options: EntityOptions }) {
  const { formData, isCreating } = crud;
  const set = (patch: Partial<SessionRecap>) => crud.setFormData((current) => ({ ...current, ...patch }));
  return (
    <FormPanel
      title={isCreating ? "Inscribe New Recap" : "Edit Recap"}
      submitLabel={isCreating ? "Inscribe Recap" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <TextField label="Session Date *" type="date" value={formData.date} onChange={(date) => set({ date })} />
      <TextField label="Session Title *" value={formData.title} onChange={(title) => set({ title })} placeholder="Enter session title…" />
      <MarkdownField
        label="Session Recap"
        value={formData.recap}
        onChange={(recap) => set({ recap })}
        rows={14}
        placeholder="Enter session recap content…"
        linkEntities={toLinkEntities(options, ["npc", "location"])}
      />
      <EntityTagPicker
        npcs={options.npc}
        locations={options.location}
        selectedNpcs={formData.tagged_npcs ?? []}
        selectedLocations={formData.tagged_locations ?? []}
        onNpcsChange={(tagged_npcs) => set({ tagged_npcs })}
        onLocationsChange={(tagged_locations) => set({ tagged_locations })}
      />
    </FormPanel>
  );
}

interface RecapDetailProps {
  recap: SessionRecap;
  options: EntityOptions;
  onEdit: () => void;
  onDelete: () => void;
}

function RecapDetail({ recap, options, onEdit, onDelete }: RecapDetailProps) {
  return (
    <DetailPanel
      title={recap.title}
      meta={<span className="grim-mono text-sm text-grim-ink-3 tracking-wider-2">{formatDate(recap.date)}</span>}
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <TaggedChips label="Tagged Souls & Places" tagged={{ npc: recap.tagged_npcs, location: recap.tagged_locations }} options={options} />
      <div className="prose-grim text-grim-ink-2 font-body text-xl leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(recap.recap, true) }} />
    </DetailPanel>
  );
}
