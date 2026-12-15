import { beforeEach, describe, expect, it, vi } from 'vitest';

const execSync = vi.fn();
vi.mock('child_process', () => {
  const mod = { execSync: (...a: unknown[]) => execSync(...a) };
  return { ...mod, default: mod };
});

beforeEach(() => { execSync.mockReset(); });

describe('GET /api/changelog', () => {
  it('lists commits and the app version', async () => {
    execSync.mockReturnValue(Buffer.from('abc1234|feat: thing|2030-01-02\ndef5678|fix: a | b|2030-01-01'));
    const { GET } = await import('@/app/api/changelog/route');
    const body = await (await GET()).json();
    expect(body.entries).toEqual([
      { hash: 'abc1234', message: 'feat: thing', date: '2030-01-02' },
      { hash: 'def5678', message: 'fix: a | b', date: '2030-01-01' },
    ]);
    expect(typeof body.version).toBe('string');
    expect(body.error).toBeUndefined();
  });

  it('still returns the version, and says why the history is missing, when git is unavailable (e.g. a deploy without .git)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    execSync.mockImplementation(() => { throw new Error('fatal: not a git repository'); });
    const { GET } = await import('@/app/api/changelog/route');
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.entries).toEqual([]);
    expect(body.error).toContain('not a git repository');
    expect(typeof body.version).toBe('string');
  });
});
