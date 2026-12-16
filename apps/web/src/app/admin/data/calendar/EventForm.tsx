"use client";

import { FormPanel } from "@/components/admin/AdminPanels";
import { Field, fieldClass, SelectField, TextField } from "@/components/admin/fields";
import type { CalendarEvent } from "@/types/interfaces";
import { AB_OFFSET } from "./calendarFormat";
import type { useCalendarCrud } from "./useCalendarCrud";

export default function EventForm({ crud }: { crud: ReturnType<typeof useCalendarCrud> }) {
  const { formData, isCreating, calendar } = crud;
  const set = (patch: Partial<CalendarEvent>) => crud.setFormData((current) => ({ ...current, ...patch }));
  const setDate = (patch: Partial<CalendarEvent["date"]>) => set({ date: { ...formData.date, ...patch } as CalendarEvent["date"] });
  const year = formData.date?.year;

  return (
    <FormPanel
      title={isCreating ? "Add New Event" : "Edit Event"}
      submitLabel={isCreating ? "Add Event" : "Save Changes"}
      isSaving={crud.isSaving}
      onSubmit={crud.handleSave}
      onCancel={crud.handleCancel}
    >
      <TextField label="Event Name *" value={formData.name} onChange={(name) => set({ name })} />
      <Field label="Description *">
        <textarea value={formData.description || ""} onChange={(e) => set({ description: e.target.value })} rows={4} className={`${fieldClass} resize-y`} />
      </Field>

      <div className="grid gap-x-3" style={{ gridTemplateColumns: "1fr 2fr" }}>
        <TextField label="Day" type="number" min="1" value={formData.date?.day?.toString() || "1"} onChange={(day) => setDate({ day: parseInt(day) || 1 })} />
        <SelectField
          label="Month"
          value={String(formData.date?.month ?? 1)}
          onChange={(month) => setDate({ month: parseInt(month) || 1 })}
          options={(calendar?.static.months ?? []).map((m, index) => ({ value: String(index + 1), label: m.name }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-x-3">
        <TextField label="Year — Azorian's Bounty" type="number" min="1" placeholder="e.g. 427" value={year?.toString() || ""} onChange={(value) => setDate({ year: parseInt(value) || 1 })} />
        <TextField label="Year — Tyr'amryn" type="number" min={AB_OFFSET + 1} placeholder="e.g. 1735" value={year ? year + AB_OFFSET : ""}
          onChange={(value) => setDate({ year: (parseInt(value) || AB_OFFSET + 1) - AB_OFFSET })} />
      </div>
      <TextField label="Category" value={formData.category} onChange={(category) => set({ category })} />
    </FormPanel>
  );
}
