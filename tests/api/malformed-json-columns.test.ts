import { describe, expect, it } from 'vitest';
import { mockDb } from '../test-utils';

// A single row with a corrupt JSON column must not take the whole list endpoint down.
const BAD = '{not json';

describe('malformed JSON columns degrade instead of 500ing', () => {
  it('locations', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, name: 'L', notes: BAD, locations: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/locations/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('quests', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, title: 'Q', notes: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/quests/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('npcs', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, name: 'N', notes: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/npcs/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('items', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, name: 'I', notes: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/items/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('deities', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, name: 'D', notes: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/deities/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('pcs', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, name: 'P', notes: BAD }] }).mockResolvedValue({ rows: [] });
    const { GET } = await import('@/app/api/data/pcs/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json())[0].notes).toEqual([]);
  });

  it('next-session reminders', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, reminders: BAD }] });
    const { GET } = await import('@/app/api/data/next-session/route');
    const res = await GET();
    expect(res.status).toBe(200);
    expect((await res.json()).reminders).toEqual([]);
  });

  it('calendar events/categories/static', async () => {
    mockDb.execute.mockResolvedValueOnce({ rows: [{ id: 1, events: BAD, categories: BAD, static: BAD }] });
    const { GET } = await import('@/app/api/data/calendar/route');
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.events).toEqual([]);
    expect(body.categories).toEqual([]);
    expect(body.static).toEqual({});
  });
});
