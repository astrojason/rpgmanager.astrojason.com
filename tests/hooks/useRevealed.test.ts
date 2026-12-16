import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useRevealed } from '@/hooks/useRevealed';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('useRevealed', () => {
  it('shows after five seconds, then fades in', () => {
    const { result } = renderHook(() => useRevealed('a.gif'));
    expect(result.current).toEqual({ show: false, fade: false });
    wait(5000);
    expect(result.current).toEqual({ show: true, fade: false });
    wait(100);
    expect(result.current).toEqual({ show: true, fade: true });
  });

  it('starts again for a different source and stays hidden without one', () => {
    const { result, rerender } = renderHook(({ src }) => useRevealed(src), { initialProps: { src: 'a.gif' as string | undefined } });
    wait(5100);
    rerender({ src: 'b.gif' });
    expect(result.current.show).toBe(false);
    rerender({ src: undefined });
    wait(5100);
    expect(result.current.show).toBe(false);
  });
});
