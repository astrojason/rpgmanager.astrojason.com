"use client";

import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { getCategoryColor } from "@/utils/calendar";
import { TENDAY_NAMES,MOON_ORDINALS,Chronicle,MonthRibbons,PageHeader,SetCurrentDate,TopBar } from "./parts";
import { GridAndRail } from "./gridParts";
import { useCalendarData, useMonthEvents, useSetCurrentDate, useViewedDate } from "./useCalendarPage";

export default function CalendarPage() {
  const isAdmin = useIsAdmin();
  usePageTracking();

  const { calendarData, loading } = useCalendarData();
  const { viewYear, setViewYear, viewMonth, setViewMonth, selectedDay, setSelectedDay } = useViewedDate(calendarData);
  const { editingDate, setEditingDate, dateForm, setDateForm, savingDate, dateError, setDateError, handleSaveCurrentDate } = useSetCurrentDate(calendarData);
  const monthEvents = useMonthEvents(calendarData, viewMonth, viewYear);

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
      <GridAndRail colCount={colCount} weekdays={weekdays} tendayWeeks={tendayWeeks} isCurrentDay={isCurrentDay} selectedDay={selectedDay} dotsForDay={dotsForDay} setSelectedDay={setSelectedDay} categories={categories} selWeekdayName={selWeekdayName} selTenday={selTenday} monthName={monthName} viewYear={viewYear} selectedDayEvents={selectedDayEvents} />

      {/* Chronicle of events */}
      <Chronicle monthEvents={monthEvents} monthName={monthName} categories={categories} months={months} />

      {/* Ornament */}
      <div className="grim-rule-ornament mt-9 mx-0 mb-0 text-center">
        <span className="grim-rule-ornament-glyph">❦</span>
      </div>

    </div>
  );
}
