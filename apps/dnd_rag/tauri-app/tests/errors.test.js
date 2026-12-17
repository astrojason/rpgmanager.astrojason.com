import { describe, expect, it, vi } from 'vitest';
import { errorText, fetchJson, isNotFound, readSse, unlessNotFound } from '../src/errors.js';

const stream = (chunks, init) => new Response(new ReadableStream({
  start(c) { chunks.forEach(s => c.enqueue(new TextEncoder().encode(s))); c.close(); },
}), init);

describe('errorText', () => {
  it('reads Tauri string rejections and Error objects', () => {
    expect(errorText('nope')).toBe('nope');
    expect(errorText(new Error('boom'))).toBe('boom');
  });
});

describe('missing files', () => {
  const missing = 'No such file or directory (os error 2)';
  it('are told apart from other read failures', () => {
    expect(isNotFound(missing)).toBe(true);
    expect(isNotFound('Permission denied (os error 13)')).toBe(false);
    expect(isNotFound('Resource deadlock avoided (os error 11)')).toBe(false);
  });
  it('give the fallback, while other failures still throw', async () => {
    await expect(unlessNotFound(Promise.reject(missing), null)).resolves.toBeNull();
    await expect(unlessNotFound(Promise.reject('Permission denied (os error 13)'), null)).rejects.toContain('Permission');
  });
});

describe('fetchJson', () => {
  it('returns the body', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"a":1}'));
    await expect(fetchJson('/x')).resolves.toEqual({ a: 1 });
  });
  it('throws with the status and server detail on a non-OK response', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"detail":"tracker down"}', { status: 502 }));
    await expect(fetchJson('/x')).rejects.toThrow('HTTP 502: tracker down');
  });
});

describe('readSse', () => {
  it('passes each event, including one split across chunks', async () => {
    const seen = [];
    await readSse(stream(['data: {"token":"a"}\n\ndata: {"to', 'ken":"b"}\n\n']), d => seen.push(d.token));
    expect(seen).toEqual(['a', 'b']);
  });
  it('throws on a non-OK response', async () => {
    await expect(readSse(stream(['bad'], { status: 500 }), () => {})).rejects.toThrow('HTTP 500: bad');
  });
  it('throws on a malformed event instead of skipping it', async () => {
    await expect(readSse(stream(['data: {oops\n\n']), () => {})).rejects.toThrow('Unreadable server event');
  });
  it('lets an error thrown by the handler through', async () => {
    await expect(readSse(stream(['data: {}\n\n']), () => { throw new Error('handler'); })).rejects.toThrow('handler');
  });
});
