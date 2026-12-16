"use client";

import type { CalendarCategory, CalendarMonth } from "@/types/interfaces";
import { CalendarEvent } from "@/types/interfaces";
import ErrorBlock from "@/components/ErrorBlock";
import { AB_OFFSET,buildDateLabel,getCategoryColor,yearLabel } from "@/utils/calendar";
import type { Dispatch,SetStateAction } from "react";

export const TENDAY_LABELS = ["I", "II", "III", "IV", "V"];

export const TENDAY_NAMES = [
  "Tenday the First",
  "Tenday the Second",
  "Tenday the Third",
  "Tenday the Fourth",
  "Tenday the Fifth",
];

export const MOON_ORDINALS = [
  "First", "Second", "Third", "Fourth", "Fifth",
  "Sixth", "Seventh", "Eighth", "Ninth", "Tenth",
  "Eleventh", "Twelfth",
];

export function TopBar({ monthName, curWeekdayName, curMonthName, initialCurrent, isAdmin, editingDate, setDateForm, setEditingDate }: {
  monthName: string;
  curWeekdayName: string;
  curMonthName: string;
  initialCurrent: { day: number; month: number; year: number; };
  isAdmin: boolean;
  editingDate: boolean;
  setDateForm: Dispatch<SetStateAction<{ day: number; month: number; year: number; }>>;
  setEditingDate: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2">
        codex / the reckoning / {monthName.toLowerCase()}
      </div>
      <div className="flex gap-2.5 items-center">
        <span className="grim-flame w-1.5 h-1.5" />
        <span className="grim-mono text-sm tracking-wider-3 text-grim-ink-2 uppercase">
          Now · {curWeekdayName}, {curMonthName} {initialCurrent.day} · {yearLabel(initialCurrent.year)}
        </span>
        {isAdmin && !editingDate && (
          <button
            className="grim-btn is-ghost py-1 px-2.5 text-sm"
            onClick={() => { setDateForm({ ...initialCurrent }); setEditingDate(true); }}
          >
            ✎ Set Date
          </button>
        )}
      </div>
    </div>
  );
}

export function SetCurrentDate({ isAdmin, editingDate, dateError, setDateError, dateForm, setDateForm, months, setEditingDate, handleSaveCurrentDate, savingDate }: {
  isAdmin: boolean;
  editingDate: boolean;
  dateError: string | null;
  setDateError: Dispatch<SetStateAction<string | null>>;
  dateForm: { day: number; month: number; year: number; };
  setDateForm: Dispatch<SetStateAction<{ day: number; month: number; year: number; }>>;
  months: CalendarMonth[];
  setEditingDate: Dispatch<SetStateAction<boolean>>;
  handleSaveCurrentDate: () => Promise<void>;
  savingDate: boolean;
}) {
  return (
    isAdmin && editingDate && (
      <div className="grim-tome mb-5 py-4 px-5">
        {dateError && <ErrorBlock error={dateError} onDismiss={() => setDateError(null)} />}
        <div className="grim-label mb-2.5">Set Current In-Game Date</div>
        <div className="flex gap-3 items-center flex-wrap">
          <div>
            <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 mb-1">DAY</div>
            <input
              type="number" min={1} max={60}
              value={dateForm.day}
              onChange={e => setDateForm(f => ({ ...f, day: Number(e.target.value) }))}
              className="w-16 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-2xl py-1.5 px-2.5 outline-none"
            />
          </div>
          <div>
            <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 mb-1">MONTH</div>
            <select
              value={dateForm.month}
              onChange={e => setDateForm(f => ({ ...f, month: Number(e.target.value) }))}
              className="bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-body text-lg py-1.5 px-2.5 outline-none"
            >
              {months.map((m, idx) => (
                <option key={idx} value={idx + 1}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 mb-1">YEAR (AB)</div>
            <input
              type="number" min={1}
              value={dateForm.year}
              onChange={e => setDateForm(f => ({ ...f, year: Number(e.target.value) }))}
              className="w-20 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-2xl py-1.5 px-2.5 outline-none"
            />
          </div>
          <div>
            <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 mb-1">YEAR (T)</div>
            <input
              type="number" min={AB_OFFSET + 1}
              value={dateForm.year ? dateForm.year + AB_OFFSET : ""}
              onChange={e => setDateForm(f => ({ ...f, year: Number(e.target.value) - AB_OFFSET }))}
              className="w-22.5 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-2xl py-1.5 px-2.5 outline-none"
            />
          </div>
          <div className="flex gap-2 self-end pb-0.5">
            <button className="grim-btn is-ghost" onClick={() => setEditingDate(false)}>Cancel</button>
            <button className="grim-btn is-ember" onClick={handleSaveCurrentDate} disabled={savingDate}>
              {savingDate ? "Saving…" : "Save Date"}
            </button>
          </div>
        </div>
      </div>
    )
  );
}

export function PageHeader({ monthName, moonOrdinal, viewYear, daysInMonth, tendayCount, setViewYear, goToPrevMonth, prevMonthName, goToNextMonth, nextMonthName }: {
  monthName: string;
  moonOrdinal: string;
  viewYear: number;
  daysInMonth: number;
  tendayCount: number;
  setViewYear: Dispatch<SetStateAction<number>>;
  goToPrevMonth: () => void;
  prevMonthName: string;
  goToNextMonth: () => void;
  nextMonthName: string;
}) {
  return (
    <div className="flex items-end justify-between gap-6 mb-5.5">
      <div>
        <div className="grim-page-eyebrow">The Reckoning · Calendar of the Bounty</div>
        <h1 className="grim-page-title mb-1">{monthName}</h1>
        <div className="grim-page-sub mb-0">
          The <b className="text-grim-gold-2">{moonOrdinal} moon</b> · AB {viewYear} / T {viewYear + AB_OFFSET} · {daysInMonth} days, {tendayCount} {tendayCount === 1 ? "tenday" : "tendays"}
        </div>
      </div>

      {/* Month navigation */}
      <div className="flex gap-1.5 shrink-0 pb-2">
        <button className="grim-btn is-ghost py-2 px-2.5" onClick={() => setViewYear((y) => y - 1)} title="Previous year">«</button>
        <button className="grim-btn is-ghost py-2 px-2.5" onClick={goToPrevMonth} title="Previous month">‹ {prevMonthName}</button>
        <div
          className="font-head text-lg tracking-widest uppercase text-grim-gold px-2.5 py-0 min-w-40 text-center flex flex-col items-center justify-center"
          style={{ lineHeight: 1.3 }}
        >
          <span>{monthName}</span>
          <span className="grim-mono text-xs tracking-wider-3 text-grim-ink-3 mt-0.5">{yearLabel(viewYear)}</span>
        </div>
        <button className="grim-btn is-ghost py-2 px-2.5" onClick={goToNextMonth} title="Next month">{nextMonthName} ›</button>
        <button className="grim-btn is-ghost py-2 px-2.5" onClick={() => setViewYear((y) => y + 1)} title="Next year">»</button>
      </div>
    </div>
  );
}

export function MonthRibbons({ monthLongEvents, categories }: {
  monthLongEvents: { event: CalendarEvent; span: [number, number]; monthLong: boolean; }[];
  categories: CalendarCategory[];
}) {
  return (
    monthLongEvents.map((e, i) => {
      const color = getCategoryColor(e.event.category, categories);
      const cat = categories.find((c) => c.id === e.event.category);
      return (
        <div
          key={i}
          className="flex items-center gap-3 mb-4.5 py-2.5 px-4"
          style={{
            background: "linear-gradient(90deg, oklch(0.40 0.16 22 / 0.22), oklch(0.40 0.16 22 / 0.04) 70%, transparent)",
            border: "1px solid oklch(0.52 0.180 22 / 0.5)",
            borderLeft: `3px solid ${color}`,
          }}
        >
          <span className="grim-mono text-xs tracking-widest-3 uppercase shrink-0" style={{ color }}>all moon ▸</span>
          <span className="font-head text-xl text-grim-ink tracking-wide">{e.event.name}</span>
          {cat && (
            <span className="grim-chip shrink-0" style={{ color, borderColor: `${color}88` }}>{cat.name}</span>
          )}
          <span className="text-lg text-grim-ink-3 flex-1 min-w-0 truncate">
            {e.event.description}
          </span>
        </div>
      );
    })
  );
}

export function TendayRows({ tendayWeeks, colCount, isCurrentDay, selectedDay, dotsForDay, setSelectedDay }: {
  tendayWeeks: number[][];
  colCount: number;
  isCurrentDay: (day: number) => boolean;
  selectedDay: number | null;
  dotsForDay: (day: number) => string[];
  setSelectedDay: Dispatch<SetStateAction<number | null>>;
}) {
  return (
    <div className="grim-stack gap-1">
      {tendayWeeks.map((week, row) => (
        <div key={row} className="grid gap-1" style={{ gridTemplateColumns: `46px repeat(${colCount}, 1fr)` }}>
          <div className="flex items-center justify-center border-r border-grim-line">
            <span className="grim-mono text-xs text-grim-ink-4 tracking-widest">
              {TENDAY_LABELS[row]}
            </span>
          </div>
          {week.map((day) => {
            const isToday = isCurrentDay(day);
            const isSel = day === selectedDay;
            const dots = dotsForDay(day);
            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`h-19.5 py-2 px-2.25 flex flex-col items-start justify-between cursor-pointer text-left font-display relative border ${isSel && !isToday ? "border-grim-gold" : "border-grim-line"}`}
                style={{
                  color: isToday ? "oklch(0.18 0.03 40)" : "var(--grim-ink-2)",
                  background: isToday
                    ? "radial-gradient(circle at 50% 35%, var(--grim-ember-2), var(--grim-ember) 90%)"
                    : "oklch(0.14 0.025 290 / 0.55)",
                  boxShadow: isToday
                    ? "0 0 16px oklch(0.72 0.165 48 / 0.45)"
                    : isSel ? "0 0 0 1px var(--grim-gold) inset" : "none",
                  borderRadius: 1,
                }}
              >
                <span className={`text-2xl leading-none ${isToday ? "opacity-100" : "opacity-90"}`}>{day}</span>
                {dots.length > 0 && (
                  <span className="flex gap-0.75">
                    {dots.map((c, k) => (
                      <span key={k} className="w-1.25 h-1.25 rounded-full" style={{ background: c, boxShadow: `0 0 5px ${c}` }} />
                    ))}
                  </span>
                )}
                {isToday && (
                  <span className="grim-mono absolute top-2 right-2 text-xs tracking-wider-2 uppercase" style={{ color: "oklch(0.20 0.03 40)" }}>
                    now
                  </span>
                )}
              </button>
            );
          })}
          {/* Empty cells for short final tenday */}
          {Array.from({ length: colCount - week.length }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="h-19.5 bg-grim-bg-overlay/20 border border-grim-line"
              style={{ borderRadius: 1 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Legend({ categories }: {
  categories: CalendarCategory[];
}) {
  return (
    categories.length > 0 && (
      <>
        <div className="grim-rule" />
        <div className="flex gap-4.5 flex-wrap items-center">
          <div className="flex items-center gap-1.75">
            <span className="w-2.25 h-2.25 rounded-full" style={{ background: "radial-gradient(circle, var(--grim-ember-2), var(--grim-ember))", boxShadow: "0 0 5px var(--grim-ember)" }} />
            <span className="grim-mono text-xs tracking-wider-2 text-grim-ink-3 uppercase">Today</span>
          </div>
          {categories.map((cat) => (
            <div key={cat.id} className="flex items-center gap-1.75">
              <span className="w-2.25 h-2.25 rounded-full" style={{ background: cat.color, boxShadow: `0 0 5px ${cat.color}` }} />
              <span className="grim-mono text-xs tracking-wider-2 text-grim-ink-3 uppercase">{cat.name}</span>
            </div>
          ))}
        </div>
      </>
    )
  );
}

export function DayRail({ selectedDay, isCurrentDay, selWeekdayName, selTenday, monthName, viewYear, selectedDayEvents, categories }: {
  selectedDay: number | null;
  isCurrentDay: (day: number) => boolean;
  selWeekdayName: string;
  selTenday: string;
  monthName: string;
  viewYear: number;
  selectedDayEvents: { event: CalendarEvent; span: [number, number]; monthLong: boolean; }[];
  categories: CalendarCategory[];
}) {
  return (
    <section className="grim-tome py-5.5 px-6">
      <div className="grim-tome-head mb-3.5">
        <h3 className="grim-tome-title text-xl">The Chosen Day</h3>
      </div>
      {selectedDay !== null ? (
        <>
          <div
            className={`font-display text-7xl ${isCurrentDay(selectedDay) ? "text-grim-ember-2" : "text-grim-gold"}`}
            style={{ lineHeight: 0.9 }}
          >
            {selectedDay}
          </div>
          <div className="font-head text-lg tracking-wider text-grim-ink-2 mt-1">
            {selWeekdayName} · {selTenday}
          </div>
          <div className="grim-mono text-sm tracking-wider-3 text-grim-ink-4 uppercase mt-0.75">
            {monthName} {selectedDay} · {yearLabel(viewYear)}{isCurrentDay(selectedDay) ? " · present" : ""}
          </div>

          <div className="grim-rule" />

          <div className="grim-label mb-2.5">Observances</div>
          {selectedDayEvents.length === 0 ? (
            <div className="text-lg text-grim-ink-4 italic">
              A quiet day. Nothing is written.
            </div>
          ) : (
            <div className="grim-stack gap-2.5">
              {selectedDayEvents.map((e, i) => {
                const color = getCategoryColor(e.event.category, categories);
                const cat = categories.find((c) => c.id === e.event.category);
                return (
                  <div key={i} className="flex gap-2.5 items-start">
                    <span className="w-1.75 h-1.75 rounded-full mt-1.5 shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                    <div>
                      <div className="font-head text-lg text-grim-ink tracking-wide">{e.event.name}</div>
                      {cat && (
                        <div className="grim-mono text-xs tracking-widest text-grim-ink-3 uppercase mt-0.25">{cat.name}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="text-lg text-grim-ink-4 italic">
          Select a day to consult the record.
        </div>
      )}
    </section>
  );
}

export function Chronicle({ monthEvents, monthName, categories, months }: {
  monthEvents: { event: CalendarEvent; span: [number, number]; monthLong: boolean; }[];
  monthName: string;
  categories: CalendarCategory[];
  months: CalendarMonth[];
}) {
  return (
    monthEvents.length > 0 && (
      <>
        <div className="grim-tome-head mb-4.5">
          <h3 className="grim-tome-title">Observances of the Moon</h3>
          <span className="grim-tome-sub">festivals &amp; holy days of {monthName}</span>
        </div>

        <div className="grid grid-cols-2 gap-4.5">
          {monthEvents.map((e, i) => {
            const color = getCategoryColor(e.event.category, categories);
            const cat = categories.find((c) => c.id === e.event.category);
            const dateLabel = buildDateLabel(e.event, months);
            return (
              <section key={i} className="grim-tome py-5 px-6" style={{ borderLeft: `3px solid ${color}` }}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h4 className="font-head text-3xl text-grim-gold tracking-wide m-0" style={{ lineHeight: 1.05 }}>{e.event.name}</h4>
                    <div className="grim-mono text-sm tracking-wider-2 text-grim-ink-3 uppercase mt-1.5">{dateLabel}</div>
                  </div>
                  {cat && (
                    <span className="grim-chip shrink-0" style={{ color, borderColor: `${color}88` }}>✦ {cat.name}</span>
                  )}
                </div>
                <p className="mt-2.5 mx-0 mb-0 text-xl text-grim-ink-2" style={{ lineHeight: 1.55 }}>{e.event.description}</p>
              </section>
            );
          })}
        </div>
      </>
    )
  );
}
