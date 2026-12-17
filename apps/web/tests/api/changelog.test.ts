import { beforeEach, describe, expect, it, vi } from 'vitest';

const execFileSync = vi.fn();
vi.mock('child_process', () => {
  const mod = { execFileSync: (...a: unknown[]) => execFileSync(...a) };
  return { ...mod, default: mod };
});

beforeEach(() => { execFileSync.mockReset(); });

describe('GET /api/changelog', () => {
  it('lists commits and the app version', async () => {
    execFileSync.mockReturnValue(Buffer.from('abc1234|feat: thing|2030-01-02\ndef5678|fix: a | b|2030-01-01'));
    const { GET } = await import('@/app/api/changelog/route');
    const body = await (await GET()).json();
    expect(body.entries).toEqual([
      { hash: 'abc1234', message: 'feat: thing', date: '2030-01-02' },
      { hash: 'def5678', message: 'fix: a | b', date: '2030-01-01' },
    ]);
    expect(typeof body.version).toBe('string');
    expect(body.error).toBeUndefined();
  });

  it('runs git without a shell (which would treat | as a pipe) and leaves out the other apps', async () => {
    execFileSync.mockReturnValue(Buffer.from(''));
    const { GET } = await import('@/app/api/changelog/route');
    await GET();
    const [file, args] = execFileSync.mock.calls[0] as [string, string[]];
    expect(file).toBe('git');
    expect(args).toContain('--pretty=format:%h|%s|%ad');
    expect(args.slice(args.indexOf('--'))).toEqual(['--', ':(top)', ':(top,exclude)apps/dnd_rag']);
  });

  it('still returns the version, and says why the history is missing, when git is unavailable (e.g. a deploy without .git)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    execFileSync.mockImplementation(() => { throw new Error('fatal: not a git repository'); });
    const { GET } = await import('@/app/api/changelog/route');
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.entries).toEqual([]);
    expect(body.error).toContain('not a git repository');
    expect(typeof body.version).toBe('string');
  });
});
