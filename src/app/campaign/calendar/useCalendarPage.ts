"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toErrorMessage } from "@/components/ErrorBlock";
import { CalendarData, CalendarEvent } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { eventSpanInMonth } from "@/utils/calendar";
import { fetchJson } from "@/utils/fetchJson";

export type MonthEvent = { event: CalendarEvent; span: [number, number]; monthLong: boolean };

export function useCalendarData() {
  const { data = null, isPending } = useQuery<CalendarData | null>({
    queryKey: ["/api/data/calendar"],
    queryFn: () => fetchJson("/api/data/calendar"),
  });
  return { calendarData: data, loading: isPending };
}

/** The month and day being looked at; follows the campaign's current date when that changes. */
export function useViewedDate(calendarData: CalendarData | null) {
  const [viewYear, setViewYear] = useState<number>(427);
  const [viewMonth, setViewMonth] = useState<number>(1);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const current = calendarData?.current;

  const [followed, setFollowed] = useState<string | null>(null);
  const dateKey = current ? `${current.year}-${current.month}-${current.day}` : null;

  // Adjusting state during render, rather than in an effect.
  if (current && dateKey !== followed) {
    setFollowed(dateKey);
    setViewYear(current.year);
    setViewMonth(current.month);
    setSelectedDay(current.day);
  }

  return { viewYear, setViewYear, viewMonth, setViewMonth, selectedDay, setSelectedDay };
}

export function useSetCurrentDate(calendarData: CalendarData | null) {
  const queryClient = useQueryClient();
  const [editingDate, setEditingDate] = useState(false);
  const [dateForm, setDateForm] = useState({ day: 0, month: 0, year: 0 });
  const [savingDate, setSavingDate] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);

  const handleSaveCurrentDate = async () => {
    if (!calendarData) return;
    setSavingDate(true);
    setDateError(null);
    try {
      const res = await authFetch("/api/data/calendar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...calendarData, current: dateForm }),
      });
      if (!res.ok) throw new Error(`Failed to save date (${res.status})`);
      await queryClient.invalidateQueries({ queryKey: ["/api/data/calendar"] });
      setEditingDate(false);
    } catch (e) {
      setDateError(toErrorMessage(e));
    } finally {
      setSavingDate(false);
    }
  };

  return { editingDate, setEditingDate, dateForm, setDateForm, savingDate, dateError, setDateError, handleSaveCurrentDate };
}

/** The player-visible events that touch the viewed month, with the days each one covers. */
export function useMonthEvents(calendarData: CalendarData | null, viewMonth: number, viewYear: number): MonthEvent[] {
  return useMemo(() => {
    if (!calendarData) return [];
    const daysInMonth = calendarData.static.months[viewMonth - 1]?.length || 40;
    return calendarData.events
      .filter((e) => !e.dmOnly)
      .flatMap((event) => {
        const span = eventSpanInMonth(event, viewMonth, viewYear, daysInMonth);
        return span ? [{ event, span, monthLong: span[0] === 1 && span[1] === daysInMonth }] : [];
      });
  }, [calendarData, viewMonth, viewYear]);
}
