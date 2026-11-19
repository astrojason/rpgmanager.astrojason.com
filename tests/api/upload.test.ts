// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const saveMock = vi.fn();
const fileMock = vi.fn(() => ({ save: saveMock }));
const bucketMock = vi.fn(() => ({ name: 'test-bucket.appspot.com', file: fileMock }));

vi.mock('firebase-admin/storage', () => ({
  getStorage: () => ({ bucket: bucketMock }),
}));
vi.mock('@/lib/firebaseAdmin', () => ({ getAdminApp: () => ({}) }));

function uploadRequest(opts: { file?: File | null; folder?: string; role?: string }) {
  const form = new FormData();
  if (opts.file) form.set('file', opts.file);
  if (opts.folder) form.set('folder', opts.folder);
  return new NextRequest('http://localhost/api/data/upload', {
    method: 'POST',
    body: form,
    headers: opts.role ? { 'x-test-role': opts.role } : {},
  });
}

const png = (size = 10, name = 'pic.png') =>
  new File([new Uint8Array(size)], name, { type: 'image/png' });

describe('upload endpoint POST', () => {
  beforeEach(() => {
    saveMock.mockReset();
    saveMock.mockResolvedValue(undefined);
    fileMock.mockClear();
    bucketMock.mockClear();
  });

  it('stores an image and returns a public url', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ file: png(), folder: 'npcs' }));
    expect(res.status).toBe(200);
    const { url } = await res.json();
    expect(url).toMatch(/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/test-bucket\.appspot\.com\/o\/npcs%2F[\w-]+\.png\?alt=media&token=[\w-]+$/);
    expect(fileMock.mock.calls[0][0]).toMatch(/^npcs\/[\w-]+\.png$/);
    const [, saveOpts] = saveMock.mock.calls[0];
    expect(saveOpts.contentType).toBe('image/png');
    expect(saveOpts.metadata.metadata.firebaseStorageDownloadTokens).toBeTruthy();
  });

  it('rejects players with 403', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ file: png(), folder: 'npcs', role: 'player' }));
    expect(res.status).toBe(403);
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('rejects a missing file', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ folder: 'npcs' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/file/i);
  });

  it('rejects non-image types (including svg)', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    for (const [type, name] of [['text/html', 'x.html'], ['image/svg+xml', 'x.svg']]) {
      const res = await POST(uploadRequest({ file: new File(['<x/>'], name, { type }), folder: 'npcs' }));
      expect(res.status).toBe(415);
    }
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('rejects files over the size limit', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ file: png(4 * 1024 * 1024 + 1), folder: 'npcs' }));
    expect(res.status).toBe(413);
    expect(saveMock).not.toHaveBeenCalled();
  });

  it('rejects unknown folders', async () => {
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ file: png(), folder: '../etc' }));
    expect(res.status).toBe(400);
  });

  it('surfaces storage failures with the full message', async () => {
    saveMock.mockRejectedValueOnce(new Error('bucket exploded'));
    const { POST } = await import('@/app/api/data/upload/route');
    const res = await POST(uploadRequest({ file: png(), folder: 'npcs' }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain('bucket exploded');
  });
});
