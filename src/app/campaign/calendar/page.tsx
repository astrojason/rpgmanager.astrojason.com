"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { CalendarData,CalendarEvent } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from '@/utils/fetchJson';
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { toErrorMessage } from "@/components/ErrorBlock";
import { eventSpanInMonth,getCategoryColor } from "@/utils/calendar";
import { TENDAY_NAMES,MOON_ORDINALS,Chronicle,DayRail,Legend,TendayRows,MonthRibbons,PageHeader,SetCurrentDate,TopBar } from "./parts";

export default function CalendarPage() {
  const [viewYear, setViewYear] = useState<number>(427);
  const [viewMonth, setViewMonth] = useState<number>(1);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const [dateForm, setDateForm] = useState({ day: 0, month: 0, year: 0 });
  const [savingDate, setSavingDate] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  usePageTracking();

  const { data: calendarData = null, isPending: loading } = useQuery<CalendarData | null>({
    queryKey: ['/api/data/calendar'],
    queryFn: () => fetchJson('/api/data/calendar'),
  });

  useEffect(() => {
    if (calendarData?.current) {
      setViewYear(calendarData.current.year);
      setViewMonth(calendarData.current.month);
      setSelectedDay(calendarData.current.day);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarData?.current?.year, calendarData?.current?.month, calendarData?.current?.day]);

  const handleSaveCurrentDate = async () => {
    if (!calendarData) return;
    setSavingDate(true);
    setDateError(null);
    try {
      const res = await authFetch('/api/data/calendar', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...calendarData, current: dateForm }),
      });
      if (!res.ok) throw new Error(`Failed to save date (${res.status})`);
      await queryClient.invalidateQueries({ queryKey: ['/api/data/calendar'] });
      setEditingDate(false);
    } catch (e) {
      setDateError(toErrorMessage(e));
    } finally {
      setSavingDate(false);
    }
  };

  // Must be before early returns to satisfy Rules of Hooks
  const monthEvents = useMemo(() => {
    if (!calendarData) return [];
    const { events, static: staticData } = calendarData;
    const months = staticData.months;
    const weekdays = staticData.weekdays;
    const colCount = weekdays.length || 10;
    const daysInMonth = months[viewMonth - 1]?.length || 40;
    return events
      .filter((e) => !e.dmOnly)
      .map((e) => {
        const span = eventSpanInMonth(e, viewMonth, viewYear, daysInMonth);
        if (!span) return null;
        return { event: e, span, monthLong: span[0] === 1 && span[1] === daysInMonth };
      })
      .filter(Boolean) as { event: CalendarEvent; span: [number, number]; monthLong: boolean }[];
  }, [calendarData, viewMonth, viewYear]);

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the codex&hellip;
        </div>
      </div>
    );
  }

  if (!calendarData) {
    return (
      <div className="pt-9 px-14 pb-20">
        <div className="text-grim-blood-2 font-mono text-base">
          Calendar data unavailable.
        </div>
      </div>
    );
  }

  const { current: initialCurrent, static: staticData, events, categories } = calendarData;
  const months = staticData.months;
  const weekdays = staticData.weekdays;
  const colCount = weekdays.length || 10;

  const currentMonthData = months[viewMonth - 1];
  const daysInMonth = currentMonthData?.length || 40;
  const monthName = currentMonthData?.name || `Month ${viewMonth}`;

  const goToPrevMonth = () => {
    if (viewMonth === 1) { setViewMonth(months.length); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const goToNextMonth = () => {
    if (viewMonth === months.length) { setViewMonth(1); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  const isCurrentDay = (day: number) =>
    viewYear === initialCurrent.year &&
    viewMonth === initialCurrent.month &&
    day === initialCurrent.day;

  function dotsForDay(day: number) {
    return monthEvents
      .filter((e) => !e.monthLong && day >= e.span[0] && day <= e.span[1])
      .map((e) => getCategoryColor(e.event.category, categories));
  }

  const selectedDayEvents =
    selectedDay !== null
      ? monthEvents.filter((e) => selectedDay >= e.span[0] && selectedDay <= e.span[1])
      : [];

  const monthLongEvents = monthEvents.filter((e) => e.monthLong);

  const tendayWeeks: number[][] = [];
  for (let i = 1; i <= daysInMonth; i += colCount) {
    tendayWeeks.push(
      Array.from({ length: Math.min(colCount, daysInMonth - i + 1) }, (_, j) => i + j)
    );
  }

  const curMonthName = months[initialCurrent.month - 1]?.name || "";
  const curWeekdayName = weekdays[(initialCurrent.day - 1) % colCount]?.name || "";

  const selWeekdayName =
    selectedDay !== null ? weekdays[(selectedDay - 1) % colCount]?.name || "" : "";
  const selTenday =
    selectedDay !== null
      ? TENDAY_NAMES[Math.floor((selectedDay - 1) / colCount)] || ""
      : "";

  const moonOrdinal = MOON_ORDINALS[viewMonth - 1] || `${viewMonth}th`;
  const tendayCount = tendayWeeks.length;
  const prevMonthName = months[viewMonth === 1 ? months.length - 1 : viewMonth - 2]?.name || "";
  const nextMonthName = months[viewMonth === months.length ? 0 : viewMonth]?.name || "";

  return (
    <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

      {/* Top bar */}
      <TopBar monthName={monthName} curWeekdayName={curWeekdayName} curMonthName={curMonthName} initialCurrent={initialCurrent} isAdmin={isAdmin} editingDate={editingDate} setDateForm={setDateForm} setEditingDate={setEditingDate} />

      {/* Admin: set current date */}
      <SetCurrentDate isAdmin={isAdmin} editingDate={editingDate} dateError={dateError} setDateError={setDateError} dateForm={dateForm} setDateForm={setDateForm} months={months} setEditingDate={setEditingDate} handleSaveCurrentDate={handleSaveCurrentDate} savingDate={savingDate} />

      {/* Page header */}
      <PageHeader monthName={monthName} moonOrdinal={moonOrdinal} viewYear={viewYear} daysInMonth={daysInMonth} tendayCount={tendayCount} setViewYear={setViewYear} goToPrevMonth={goToPrevMonth} prevMonthName={prevMonthName} goToNextMonth={goToNextMonth} nextMonthName={nextMonthName} />

      {/* Month-long ribbons */}
      <MonthRibbons monthLongEvents={monthLongEvents} categories={categories} />

      {/* Grid + selected-day rail */}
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

      {/* Chronicle of events */}
      <Chronicle monthEvents={monthEvents} monthName={monthName} categories={categories} months={months} />

      {/* Ornament */}
      <div className="grim-rule-ornament mt-9 mx-0 mb-0 text-center">
        <span className="grim-rule-ornament-glyph">❦</span>
      </div>

    </div>
  );
}
