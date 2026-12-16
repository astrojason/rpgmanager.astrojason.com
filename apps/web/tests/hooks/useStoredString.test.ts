import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useStoredString } from '@/hooks/useStoredString';

afterEach(() => vi.unstubAllGlobals());

describe('useStoredString', () => {
  it('reads the stored value', () => {
    vi.stubGlobal('sessionStorage', { getItem: (key: string) => (key === 'k' ? 'v' : null) });
    const { result } = renderHook(() => useStoredString('sessionStorage', 'k'));
    expect(result.current).toEqual({ value: 'v', error: null });
  });

  it('reports storage that cannot be read', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); } });
    const { result } = renderHook(() => useStoredString('localStorage', 'k'));
    expect(result.current).toEqual({ value: null, error: 'blocked' });
  });
});
