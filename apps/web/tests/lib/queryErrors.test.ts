import { beforeEach, describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { STALE_TIME_MS, clearQueryErrors, createQueryClient, getQueryErrors, pushQueryError, dismissQueryError } from '@/lib/queryClient';

beforeEach(() => clearQueryErrors());

describe('query error store', () => {
  it('records a failed query so the UI can show it', async () => {
    const client: QueryClient = createQueryClient();
    await client.fetchQuery({ queryKey: ['/api/data/boom'], queryFn: () => { throw new Error('GET /api/data/boom failed (500)'); }, retry: false }).catch(() => {});
    expect(getQueryErrors().map(e => e.message).join('\n')).toContain('GET /api/data/boom failed (500)');
  });

  it('ignores the expected signed-out failure', async () => {
    const client = createQueryClient();
    await client.fetchQuery({ queryKey: ['/api/data/x'], queryFn: () => { throw new Error('User is not authenticated'); }, retry: false }).catch(() => {});
    expect(getQueryErrors()).toHaveLength(0);
  });

  it('does not stack duplicates of the same message', () => {
    pushQueryError('same');
    pushQueryError('same');
    expect(getQueryErrors()).toHaveLength(1);
  });

  it('dismisses by id', () => {
    pushQueryError('a');
    const [{ id }] = getQueryErrors();
    dismissQueryError(id);
    expect(getQueryErrors()).toHaveLength(0);
  });

  it('treats data as stale within minutes so players see DM edits during a session', () => {
    expect(STALE_TIME_MS).toBeLessThanOrEqual(5 * 60 * 1000);
    expect(createQueryClient().getDefaultOptions().queries?.staleTime).toBe(STALE_TIME_MS);
  });
});
