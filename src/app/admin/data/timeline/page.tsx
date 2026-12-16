"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { DetailPanel, EmptyState, FormPanel } from "@/components/admin/AdminPanels";
import { MarkdownField, TextField } from "@/components/admin/fields";
import { useCrudResource } from "@/hooks/useCrudResource";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { renderMarkdownWithLinks } from "@/utils/markdown";

interface TimelineEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  category?: string;
  gm_notes?: string;
}

function useTimelineCrud() {
  return useCrudResource<TimelineEvent>({
    endpoint: "/api/data/timeline",
    getId: (ev) => ev.id,
    validate: (f) => (!f.title || !f.date || !f.description ? "Please fill in all required fields" : null),
    successMessage: (creating) => (creating ? "Event created successfully!" : "Event updated successfully!"),
    saveErrorMessage: () => "Failed to save event",
    deleteConfirmMessage: (ev) => `Are you sure you want to delete "${ev.title}"?`,
    deleteErrorMessage: "Failed to delete event",
    deleteSuccessMessage: "Event deleted successfully!",
  });
}

export default function TimelineManagementPage() {
  const crud = useTimelineCrud();
  const term = crud.searchTerm.toLowerCase();
  const events = crud.items.filter((event) =>
    [event.title, event.description, event.date].some((text) => text?.toLowerCase().includes(term)));

  useListArrowNav({ items: events, selected: crud.selected, getId: (e) => e.id, dataAttr: "data-event-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Loading Timeline..." />;

  return (
    <AdminPage
      {...crudPageProps(crud)}
      eyebrow="Behind the Screen · Events"
      title="The Timeline"
      subtitle="Chronicle the turning of history — events, ages, and turning points."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ id: `event-${Date.now()}`, title: "", date: "", description: "", category: "" })}>
          + Mark Event
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search events..." emptyText="No events found" isEmpty={events.length === 0}>
          {events.map((event) => {
            const selected = crud.selected?.id === event.id;
            return (
              <AdminRow key={event.id} data-event-id={event.id} selected={selected} onSelect={() => crud.handleView(event)}
                actions={<RowActions onEdit={() => crud.handleEdit(event)} onDelete={() => crud.handleDelete(event)} />}>
                <RowTitle selected={selected}>{event.title}</RowTitle>
                <RowMeta>{event.date}</RowMeta>
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      <TimelineDetail crud={crud} />
    </AdminPage>
  );
}

function TimelineDetail({ crud }: { crud: ReturnType<typeof useTimelineCrud> }) {
  if (crud.isCreating || crud.isEditing) return <TimelineForm crud={crud} />;
  const event = crud.selected;
  if (!event) return <EmptyState icon="☾" title="Nothing selected" text="Choose an event from the chronicle, or mark a new one." />;
  return (
    <DetailPanel
      title={event.title}
      meta={
        <>
          <span className="grim-chip">{event.date}</span>
          {event.category && <span className="grim-chip is-ember">{event.category}</span>}
        </>
      }
      onEdit={() => crud.handleEdit(event)}
      onDelete={() => crud.handleDelete(event)}
    >
      <div className="grim-flavor" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(event.description || "", true) }} />
    </DetailPanel>
  );
}

function TimelineForm({ crud }: { crud: ReturnType<typeof useTimelineCrud> }) {
  const { formData, isCreating } = crud;
  const set = (patch: Partial<TimelineEvent>) => crud.setFormData((current) => ({ ...current, ...patch }));
  return (
    <FormPanel
      title={isCreating ? "Mark New Event" : "Edit Event"}
      submitLabel={isCreating ? "Mark Event" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <TextField label="Title *" value={formData.title} onChange={(title) => set({ title })} required />
      <TextField label="Date *" value={formData.date} onChange={(date) => set({ date })} placeholder="e.g., 15th of Reaping, 1482 AC" required />
      <TextField label="Category" value={formData.category} onChange={(category) => set({ category })} placeholder="e.g., Campaign, Historical, Personal" />
      <MarkdownField label="Description *" value={formData.description} onChange={(description) => set({ description })} rows={6} />
      <MarkdownField label="GM Notes" value={formData.gm_notes} onChange={(gm_notes) => set({ gm_notes })} />
    </FormPanel>
  );
}
