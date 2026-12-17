import type { CalendarData, CalendarEvent } from "@/types/interfaces";

export const AB_OFFSET = 1308; // Tyr'amryn year = AB year + AB_OFFSET

export const monthName = (calendar: CalendarData | null, month: number) =>
  calendar?.static.months[month - 1]?.name ?? `Month ${month}`;

/** A multi-day event stores every day; show it as a range. */
export const dayLabel = (day: CalendarEvent["date"]["day"]) =>
  Array.isArray(day) ? `${day[0]}–${day[day.length - 1]}` : String(day);
