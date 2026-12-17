import { describe, expect, it } from 'vitest';
import { adjacentRecaps } from '@/utils/recapNav';

const r = (id: string, date: string, title = id) => ({ id, date, title });

describe('adjacentRecaps', () => {
  const all = [r('c', '2026-03-01'), r('a', '2026-01-01'), r('b', '2026-02-01')];

  it('returns the previous and next recap in date order regardless of list order', () => {
    expect(adjacentRecaps(all, 'b')).toEqual({ prev: all[1], next: all[0] });
  });

  it('has no previous for the first and no next for the last', () => {
    expect(adjacentRecaps(all, 'a').prev).toBeNull();
    expect(adjacentRecaps(all, 'c').next).toBeNull();
  });

  it('breaks same-date ties by session number so two sessions in one day stay ordered', () => {
    const tie = [{ ...r('y', '2026-01-01'), session_number: 2 }, { ...r('x', '2026-01-01'), session_number: 1 }];
    expect(adjacentRecaps(tie, 'x').next?.id).toBe('y');
    expect(adjacentRecaps(tie, 'y').prev?.id).toBe('x');
  });

  it('returns nulls for an unknown id', () => {
    expect(adjacentRecaps(all, 'zzz')).toEqual({ prev: null, next: null });
  });

  it('ignores recaps without an id (they have no page to link to)', () => {
    const list: { id?: string; date: string; title: string }[] = [r('a', '2026-01-01'), { date: '2026-02-01', title: 'orphan' }, r('b', '2026-03-01')];
    expect(adjacentRecaps(list, 'a').next?.id).toBe('b');
  });
});
