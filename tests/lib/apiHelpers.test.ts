import { describe, expect, it, vi } from 'vitest';
import { safeJsonParse } from '@/lib/apiHelpers';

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
