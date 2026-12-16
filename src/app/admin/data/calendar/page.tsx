"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { DetailPanel, EmptyState } from "@/components/admin/AdminPanels";
import type { CalendarData, CalendarEvent } from "@/types/interfaces";
import { AB_OFFSET, dayLabel, monthName } from "./calendarFormat";
import CurrentDateCard from "./CurrentDateCard";
import EventForm from "./EventForm";
import { useCalendarCrud } from "./useCalendarCrud";

const newEvent = (): Partial<CalendarEvent> => ({
  id: `event-${Date.now()}`,
  name: "",
  description: "",
  date: { day: 1, month: 1, year: 1 },
  category: "",
  sort: { timestamp: Date.now(), order: "" },
});

export default function CalendarManagementPage() {
  const crud = useCalendarCrud();
  const term = crud.searchTerm.toLowerCase();
  const events = crud.events.filter((e) => [e.name, e.description, e.category].some((text) => text?.toLowerCase().includes(term)));
  const selected = crud.selected;

  if (crud.loading) return <AdminLoading label="Loading Calendar…" />;

  return (
    <AdminPage
      {...crudPageProps(crud)}
      eyebrow="Behind the Screen · Calendar"
      title="Calendar"
      subtitle="Tend the world calendar — sessions, festivals, and the turning of days."
      actions={<button className="grim-btn is-ember" onClick={() => crud.handleCreate(newEvent())}>+ Add Event</button>}
      banner={<CurrentDateCard calendar={crud.calendar} onSave={crud.saveCurrentDate} />}
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search events..." emptyText="No calendar events found" isEmpty={events.length === 0}>
          {events.map((event) => {
            const isSelected = selected?.id === event.id;
            return (
              <AdminRow key={event.id} selected={isSelected} onSelect={() => crud.handleView(event)}
                actions={<RowActions onEdit={() => crud.handleEdit(event)} onDelete={() => crud.handleDelete(event)} />}>
                <RowTitle selected={isSelected}>{event.name}</RowTitle>
                <RowMeta>{monthName(crud.calendar, event.date.month)} {dayLabel(event.date.day)} · AB {event.date.year} / T {event.date.year + AB_OFFSET}</RowMeta>
                {event.category && <span className="grim-chip is-ember mt-1 inline-block">{event.category}</span>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <EventForm crud={crud} />
      ) : selected ? (
        <EventDetail event={selected} calendar={crud.calendar} onEdit={() => crud.handleEdit(selected)} onDelete={() => crud.handleDelete(selected)} />
      ) : (
        <EmptyState icon="✠" title="Nothing selected" text="Choose an event from the calendar, or add a new one." />
      )}
    </AdminPage>
  );
}

interface EventDetailProps {
  event: CalendarEvent;
  calendar: CalendarData | null;
  onEdit: () => void;
  onDelete: () => void;
}

function EventDetail({ event, calendar, onEdit, onDelete }: EventDetailProps) {
  return (
    <DetailPanel
      title={event.name}
      meta={
        <>
          <span className="grim-chip">{monthName(calendar, event.date.month)} {dayLabel(event.date.day)}</span>
          <span className="grim-chip">AB {event.date.year} / T {event.date.year + AB_OFFSET}</span>
          {event.category && <span className="grim-chip is-ember">{event.category}</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <p className="grim-flavor whitespace-pre-wrap">{event.description}</p>
    </DetailPanel>
  );
}
