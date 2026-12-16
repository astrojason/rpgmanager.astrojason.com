import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDmMode } from '@/hooks/useDmMode';

describe('useDmMode', () => {
  it('follows the role once it loads', () => {
    const { result, rerender } = renderHook(({ allowed }) => useDmMode(allowed), { initialProps: { allowed: false } });
    expect(result.current[0]).toBe(false);
    rerender({ allowed: true });
    expect(result.current[0]).toBe(true);
  });

  it('lets a DM switch to the player view and back', () => {
    const { result } = renderHook(() => useDmMode(true));
    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
  });

  it('never turns on for someone who is not allowed', () => {
    const { result } = renderHook(() => useDmMode(false));
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(false);
  });
});
