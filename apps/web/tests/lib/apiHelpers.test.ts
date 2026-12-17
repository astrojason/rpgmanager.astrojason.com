import { describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { safeJsonParse, parseJsonArray, readRoute, deleteHandler, groupIds, replaceLinks, deleteWithLinks, inTransaction, upsertSingleton } from '@/lib/apiHelpers';
import { verifyRequestAuth } from '@/lib/apiAuth';

vi.mock('@/lib/apiAuth', () => ({ verifyRequestAuth: vi.fn() }));

describe('safeJsonParse', () => {
  it('parses valid JSON', () => {
    expect(safeJsonParse('["a","b"]', [])).toEqual(['a', 'b']);
  });

  it('returns the fallback for malformed JSON instead of throwing', () => {
    expect(safeJsonParse('The Breake...', [])).toEqual([]);
  });

  it('returns the fallback for null/undefined input', () => {
    expect(safeJsonParse(null, [])).toEqual([]);
    expect(safeJsonParse(undefined, [])).toEqual([]);
  });

  it('logs a warning with the offending value when parsing fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    safeJsonParse('not json', []);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('not json'));
    warn.mockRestore();
  });
});

describe('unreadable stored values', () => {
  const run = (role: 'dm' | 'player') => {
    vi.mocked(verifyRequestAuth).mockResolvedValue({ user: { uid: 'u', role } } as never);
    return readRoute(undefined, 'log', 'failed', async () => NextResponse.json({
      a: safeJsonParse('secret plan', []),
      b: parseJsonArray('{"legacy":true}'),
      c: parseJsonArray(''),
    }));
  };
  const warnings = (res: Response) => JSON.parse(decodeURIComponent(res.headers.get('x-data-warnings') ?? 'null'));

  it('tells the reader what was shown as empty, with the values for a GM', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const list = warnings(await run('dm'));
    expect(list).toHaveLength(2);
    expect(list.join()).toContain('secret plan');
  });

  it('does not show stored values to a player', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const list = warnings(await run('player'));
    expect(list.join()).toContain('2 stored values');
    expect(list.join()).not.toContain('secret plan');
  });
});

describe('withErrorHandling', () => {
  it('turns a malformed request body into a 400 that says what was wrong', async () => {
    const { withErrorHandling } = await import('@/lib/apiHelpers');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const req = new Request('http://test/x', { method: 'POST', body: '{oops' });
    const res = (await withErrorHandling(async () => { await req.json(); return new Response('ok'); }, 'label', 'Failed to save')) as Response;
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/invalid json/i);
  });

  it('keeps unexpected failures as a 500 with the generic message', async () => {
    const { withErrorHandling } = await import('@/lib/apiHelpers');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = (await withErrorHandling(async () => { throw new Error('db down'); }, 'label', 'Failed to save')) as Response;
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to save');
  });
});

describe('shared route helpers', () => {
  const request = (role: 'admin' | 'player' = 'admin', query = '') =>
    new NextRequest(`http://test/api${query}`, { headers: { 'x-test-role': role } });

  it('readRoute hands the caller role to the handler and maps failures to a 500', async () => {
    const ok = await readRoute(request('player'), 'label', 'failed', async (role) => NextResponse.json({ role }));
    expect(await ok.json()).toEqual({ role: 'player' });

    vi.spyOn(console, 'error').mockImplementation(() => {});
    const bad = await readRoute(request(), 'label', 'failed', async () => { throw new Error('boom'); });
    expect(bad.status).toBe(500);
    expect(await bad.json()).toEqual({ error: 'failed' });
  });

  it('deleteHandler requires an id, reports a missing row and confirms a delete', async () => {
    const remove = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const DELETE = deleteHandler({ idRequiredMessage: 'need id', notFoundMessage: 'gone', logLabel: 'l', failureMessage: 'f', remove });

    expect((await DELETE(request())).status).toBe(400);
    expect(remove).not.toHaveBeenCalled();
    expect((await DELETE(request('admin', '?id=7'))).status).toBe(404);
    expect(await (await DELETE(request('admin', '?id=7'))).json()).toEqual({ success: true });
    expect(remove).toHaveBeenLastCalledWith(expect.anything(), '7');
  });

  it('groupIds collects values per key as strings', () => {
    expect(groupIds([{ a: 1, b: 2 }, { a: 1, b: 3 }, { a: 4, b: 5 }], 'a', 'b'))
      .toEqual(new Map([['1', ['2', '3']], ['4', ['5']]]));
  });

  it('replaceLinks deletes every link set before inserting the new rows', async () => {
    const db = { batch: vi.fn() };
    await replaceLinks(db as never, 'quest_id', 9, [['quest_npcs', 'npc_id', [1]], ['quest_factions', 'faction_id', []]]);
    expect(db.batch).toHaveBeenCalledWith([
      { sql: 'DELETE FROM quest_npcs WHERE quest_id=?', args: [9] },
      { sql: 'DELETE FROM quest_factions WHERE quest_id=?', args: [9] },
      { sql: 'INSERT OR IGNORE INTO quest_npcs (quest_id, npc_id) VALUES (?,?)', args: [9, 1] },
    ], 'write');
  });

  it('deleteWithLinks reports whether the main row existed', async () => {
    const db = { batch: vi.fn().mockResolvedValue([{ rowsAffected: 1 }, { rowsAffected: 0 }]) };
    expect(await deleteWithLinks(db as never, 'items', 3, [['item_npcs', 'item_id']])).toBe(false);
  });

  it('inTransaction commits on true, rolls back on false and on error', async () => {
    const tx = { commit: vi.fn(), rollback: vi.fn() };
    const db = { transaction: vi.fn().mockResolvedValue(tx) };
    await inTransaction(db as never, async () => true);
    expect(tx.commit).toHaveBeenCalledTimes(1);
    expect(await inTransaction(db as never, async () => false)).toBe(false);
    await expect(inTransaction(db as never, async () => { throw new Error('x'); })).rejects.toThrow('x');
    expect(tx.rollback).toHaveBeenCalledTimes(2);
  });

  it('upsertSingleton writes row 1 and updates every column on conflict', async () => {
    const db = { execute: vi.fn() };
    await upsertSingleton(db as never, 'campaign_chapter', { title: 't', arc: null });
    expect(db.execute).toHaveBeenCalledWith({
      sql: 'INSERT INTO campaign_chapter (id,title,arc) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,arc=excluded.arc',
      args: ['t', null],
    });
  });
});
