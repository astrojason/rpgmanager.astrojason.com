import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDeepLink } from '@/hooks/useDeepLink';

const link = (query: string) => new URLSearchParams(query);

describe('useDeepLink', () => {
  it('follows the link once the data is ready, and only once per navigation', () => {
    const follow = vi.fn();
    const params = link('quest=a');
    const { result, rerender } = renderHook(
      ({ ready, search }) => useDeepLink(search, 'quest', ready, follow),
      { initialProps: { ready: false, search: params } },
    );
    expect(follow).not.toHaveBeenCalled();

    rerender({ ready: true, search: params });
    rerender({ ready: true, search: params });
    expect(follow).toHaveBeenCalledTimes(1);
    expect(follow).toHaveBeenCalledWith('a');
    expect(result.current?.id).toBe('a');

    rerender({ ready: true, search: link('quest=b') });
    expect(follow).toHaveBeenLastCalledWith('b');
  });

  it('does nothing without the parameter', () => {
    const follow = vi.fn();
    const params = link('');
    const { result } = renderHook(() => useDeepLink(params, 'quest', true, follow));
    expect(follow).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});
