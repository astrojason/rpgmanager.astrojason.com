"use client";

import { useState } from "react";
import type { CalendarData } from "@/types/interfaces";
import { AB_OFFSET, monthName } from "./calendarFormat";

const DAYS_PER_MONTH = 40;
const boxClass = "bg-grim-bg-4 border border-grim-line-2 text-grim-ink py-1.5 px-2.5 outline-none";
const numberClass = `${boxClass} font-display text-2xl`;

type CurrentDate = NonNullable<CalendarData["current"]>;

/** Stepping past either end of the month wraps round. */
const wrapDay = (day: number) => (day > DAYS_PER_MONTH ? 1 : day < 1 ? DAYS_PER_MONTH : day);

function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block grim-mono text-xs tracking-wider-3 text-grim-ink-4 mb-1">{label}</span>
      {children}
    </label>
  );
}

interface DateEditorProps {
  calendar: CalendarData | null;
  onSave: (date: CurrentDate) => Promise<boolean>;
  onClose: () => void;
}

function DateEditor({ calendar, onSave, onClose }: DateEditorProps) {
  const [date, setDate] = useState<CurrentDate>(calendar?.current ?? { day: 1, month: 1, year: 1 });
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<CurrentDate>) => setDate((current) => ({ ...current, ...patch }));

  const save = async () => {
    setSaving(true);
    const saved = await onSave(date);
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <div className="flex gap-3 items-end flex-wrap">
      <Box label="DAY">
        <input type="number" value={date.day} className={`w-16 ${numberClass}`}
          onChange={(e) => { const day = parseInt(e.target.value, 10); if (!isNaN(day)) set({ day: wrapDay(day) }); }} />
      </Box>
      <Box label="MONTH">
        <select value={date.month} onChange={(e) => set({ month: Number(e.target.value) })} className={`${boxClass} font-body text-lg`}>
          {(calendar?.static.months ?? []).map((m, index) => <option key={index} value={index + 1}>{m.name}</option>)}
        </select>
      </Box>
      <Box label="YEAR (AB)">
        <input type="number" min={1} value={date.year} onChange={(e) => set({ year: Number(e.target.value) })} className={`w-20 ${numberClass}`} />
      </Box>
      <Box label="YEAR (T)">
        <input type="number" min={1} value={date.year ? date.year + AB_OFFSET : ""}
          onChange={(e) => set({ year: Number(e.target.value) - AB_OFFSET })} className={`w-22.5 ${numberClass}`} />
      </Box>
      <div className="flex gap-2">
        <button className="grim-btn is-ghost" onClick={onClose}>Cancel</button>
        <button className="grim-btn is-ember" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Date"}</button>
      </div>
    </div>
  );
}

export default function CurrentDateCard({ calendar, onSave }: { calendar: CalendarData | null; onSave: DateEditorProps["onSave"] }) {
  const [editing, setEditing] = useState(false);
  const current = calendar?.current;
  return (
    <div className="grim-tome mb-6 flex items-center gap-6 flex-wrap" style={{ padding: "16px 20px" }}>
      <div>
        <div className="grim-label mb-1">Current In-Game Date</div>
        {current ? (
          <div>
            <div className="font-display text-3xl text-grim-gold">
              Day {current.day} · {monthName(calendar, current.month)} · AB {current.year}
            </div>
            <div className="grim-mono text-sm text-grim-ink-4 tracking-wider-3 mt-0.5">
              Tyr&apos;amryn Year {current.year + AB_OFFSET}
            </div>
          </div>
        ) : (
          <div className="text-grim-ink-4 font-body text-lg">Not set</div>
        )}
      </div>
      {editing ? (
        <DateEditor calendar={calendar} onSave={onSave} onClose={() => setEditing(false)} />
      ) : (
        <button className="grim-btn is-ghost py-1.5 px-3.5 text-lg" onClick={() => setEditing(true)}>✎ Set Date</button>
      )}
    </div>
  );
}
