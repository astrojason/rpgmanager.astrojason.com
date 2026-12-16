import { describe, expect, it, vi } from 'vitest';
import { BACKUP_ENDPOINTS, createBackup } from '@/utils/backup';

const now = new Date('2030-01-02T03:04:05Z');

describe('createBackup', () => {
  it('fetches every endpoint and keys the data by name, with metadata', async () => {
    const fetcher = vi.fn(async (url: string) => [{ from: url }]);
    const backup = await createBackup({ fetcher, now, appVersion: '9.9.9' });
    expect(backup.exportedAt).toBe('2030-01-02T03:04:05.000Z');
    expect(backup.appVersion).toBe('9.9.9');
    expect(Object.keys(backup.data).sort()).toEqual(BACKUP_ENDPOINTS.map(e => e.key).sort());
    expect(backup.data.npcs).toEqual([{ from: '/api/data/npcs' }]);
    expect(fetcher).toHaveBeenCalledTimes(BACKUP_ENDPOINTS.length);
  });

  it('reports progress as each dataset arrives', async () => {
    const seen: number[] = [];
    await createBackup({ fetcher: async () => [], now, appVersion: '1', onProgress: (done) => seen.push(done) });
    expect(seen).toHaveLength(BACKUP_ENDPOINTS.length);
    expect(seen[seen.length - 1]).toBe(BACKUP_ENDPOINTS.length);
  });

  it('fails loudly, naming every dataset that could not be read, instead of writing a partial backup', async () => {
    const fetcher = async (url: string) => {
      if (url.includes('npcs') || url.includes('quests')) throw new Error(`boom ${url}`);
      return [];
    };
    await expect(createBackup({ fetcher, now, appVersion: '1' })).rejects.toThrow(/npcs[\s\S]*quests|quests[\s\S]*npcs/);
  });
});
