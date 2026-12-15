import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJson } from '@/utils/fetchJson';

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

describe('fetchJson', () => {
  it('returns the parsed body on success', async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify([1, 2]), { status: 200 })) as unknown as typeof fetch;
    expect(await fetchJson('/api/data/x')).toEqual([1, 2]);
  });

  it('throws with the URL, status and server message on a non-ok response', async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response('{"error":"Forbidden"}', { status: 403, statusText: 'Forbidden' })) as unknown as typeof fetch;
    await expect(fetchJson('/api/data/x')).rejects.toThrow(/\/api\/data\/x[\s\S]*403[\s\S]*Forbidden/);
  });
});
