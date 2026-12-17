"use client";

import type { CalendarCategory, CalendarWeekday } from "@/types/interfaces";
import { CalendarEvent } from "@/types/interfaces";
import { DayRail,Legend,TendayRows } from "./parts";
import type { Dispatch,SetStateAction } from "react";

export function GridAndRail({ colCount, weekdays, tendayWeeks, isCurrentDay, selectedDay, dotsForDay, setSelectedDay, categories, selWeekdayName, selTenday, monthName, viewYear, selectedDayEvents }: {
  colCount: number;
  weekdays: CalendarWeekday[];
  tendayWeeks: number[][];
  isCurrentDay: (day: number) => boolean;
  selectedDay: number | null;
  dotsForDay: (day: number) => string[];
  setSelectedDay: Dispatch<SetStateAction<number | null>>;
  categories: CalendarCategory[];
  selWeekdayName: string;
  selTenday: string;
  monthName: string;
  viewYear: number;
  selectedDayEvents: { event: CalendarEvent; span: [number, number]; monthLong: boolean; }[];
}) {
  return (
    <div className="grid items-start gap-5.5 mb-7.5" style={{ gridTemplateColumns: "1fr 320px" }}>

      {/* Calendar tome */}
      <section className="grim-tome py-5.5 px-6">
        {/* Weekday header */}
        <div className="grid gap-1 mb-2" style={{ gridTemplateColumns: `46px repeat(${colCount}, 1fr)` }}>
          <div />
          {weekdays.map((wd, i) => (
            <div
              key={i}
              className="grim-mono text-xs tracking-wider text-grim-ink-4 text-center uppercase pb-2 border-b border-grim-line"
            >
              {wd.name}
            </div>
          ))}
        </div>

        {/* Tenday rows */}
        <TendayRows tendayWeeks={tendayWeeks} colCount={colCount} isCurrentDay={isCurrentDay} selectedDay={selectedDay} dotsForDay={dotsForDay} setSelectedDay={setSelectedDay} />

        {/* Legend */}
        <Legend categories={categories} />
      </section>

      {/* Selected-day rail */}
      <DayRail selectedDay={selectedDay} isCurrentDay={isCurrentDay} selWeekdayName={selWeekdayName} selTenday={selTenday} monthName={monthName} viewYear={viewYear} selectedDayEvents={selectedDayEvents} categories={categories} />
    </div>
  );
}
