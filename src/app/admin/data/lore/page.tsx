"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { DetailPanel, EmptyState, FormPanel } from "@/components/admin/AdminPanels";
import { Checkbox, MarkdownField, TextField } from "@/components/admin/fields";
import { useCrudResource } from "@/hooks/useCrudResource";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { renderMarkdownWithLinks } from "@/utils/markdown";

interface LoreEntry {
  id: string;
  title: string;
  category?: string;
  content: string;
  hidden?: boolean;
  gm_notes?: string;
}

function useLoreCrud() {
  return useCrudResource<LoreEntry>({
    endpoint: "/api/data/lore",
    getId: (entry) => entry.id,
    validate: (f) => (!f.title || !f.content ? "Please fill in all required fields" : null),
    successMessage: (creating) => (creating ? "Entry created successfully!" : "Entry updated successfully!"),
    saveErrorMessage: () => "Failed to save entry",
    deleteConfirmMessage: (entry) => `Are you sure you want to delete "${entry.title}"?`,
    deleteErrorMessage: "Failed to delete entry",
    deleteSuccessMessage: "Entry deleted successfully!",
  });
}

export default function LoreManagementPage() {
  const crud = useLoreCrud();
  const term = crud.searchTerm.toLowerCase();
  const entries = crud.items.filter((entry) =>
    [entry.title, entry.content, entry.category].some((text) => text?.toLowerCase().includes(term)));

  useListArrowNav({ items: entries, selected: crud.selected, getId: (e) => e.id, dataAttr: "data-lore-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Loading Lore..." />;

  return (
    <AdminPage
      {...crudPageProps(crud)}
      eyebrow="Behind the Screen · Lore"
      title="The Lorebook"
      subtitle="Record the history, legends, and world-building of the setting."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ id: `lore-${Date.now()}`, title: "", category: "", content: "", hidden: false })}>
          + Add Lore
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search lore..." emptyText="No lore found" isEmpty={entries.length === 0}>
          {entries.map((entry) => {
            const selected = crud.selected?.id === entry.id;
            return (
              <AdminRow key={entry.id} data-lore-id={entry.id} selected={selected} onSelect={() => crud.handleView(entry)}
                actions={<RowActions onEdit={() => crud.handleEdit(entry)} onDelete={() => crud.handleDelete(entry)} />}>
                <RowTitle selected={selected}>{entry.title}</RowTitle>
                <RowMeta>{entry.category}</RowMeta>
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      <LoreDetail crud={crud} />
    </AdminPage>
  );
}

function LoreDetail({ crud }: { crud: ReturnType<typeof useLoreCrud> }) {
  if (crud.isCreating || crud.isEditing) return <LoreForm crud={crud} />;
  const entry = crud.selected;
  if (!entry) return <EmptyState icon="📚" title="Nothing selected" text="Choose an entry from the lorebook, or add a new one." />;
  return (
    <DetailPanel
      title={entry.title}
      meta={(entry.hidden || entry.category) && (
        <>
          {entry.hidden && <span className="grim-chip">Hidden</span>}
          {entry.category && <span className="grim-chip is-ember">{entry.category}</span>}
        </>
      )}
      onEdit={() => crud.handleEdit(entry)}
      onDelete={() => crud.handleDelete(entry)}
    >
      <div className="grim-flavor" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(entry.content || "", true) }} />
    </DetailPanel>
  );
}

function LoreForm({ crud }: { crud: ReturnType<typeof useLoreCrud> }) {
  const { formData, isCreating } = crud;
  const set = (patch: Partial<LoreEntry>) => crud.setFormData((current) => ({ ...current, ...patch }));
  return (
    <FormPanel
      title={isCreating ? "New Lore Entry" : "Edit Lore Entry"}
      submitLabel={isCreating ? "Add Lore" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <TextField label="Title *" value={formData.title} onChange={(title) => set({ title })} required />
      <TextField label="Category" value={formData.category} onChange={(category) => set({ category })} placeholder="e.g., History, Legends, Magic" />
      <MarkdownField label="Content *" value={formData.content} onChange={(content) => set({ content })} rows={10} />
      <Checkbox label="Hidden from players" checked={formData.hidden} onChange={(hidden) => set({ hidden })} />
      <MarkdownField label="GM Notes" value={formData.gm_notes} onChange={(gm_notes) => set({ gm_notes })} />
    </FormPanel>
  );
}
