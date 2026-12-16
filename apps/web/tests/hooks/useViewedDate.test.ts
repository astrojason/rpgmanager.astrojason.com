import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useViewedDate } from '@/app/campaign/calendar/useCalendarPage';
import type { CalendarData } from '@/types/interfaces';

const data = (day: number) => ({ current: { year: 500, month: 3, day } }) as CalendarData;

describe('useViewedDate', () => {
  it('follows the campaign date, but leaves browsing alone until it changes', () => {
    const { result, rerender } = renderHook(({ calendar }) => useViewedDate(calendar), {
      initialProps: { calendar: null as CalendarData | null },
    });
    rerender({ calendar: data(4) });
    expect(result.current).toMatchObject({ viewYear: 500, viewMonth: 3, selectedDay: 4 });

    act(() => result.current.setViewMonth(7));
    rerender({ calendar: data(4) });
    expect(result.current.viewMonth).toBe(7);

    rerender({ calendar: data(5) });
    expect(result.current).toMatchObject({ viewMonth: 3, selectedDay: 5 });
  });
});
