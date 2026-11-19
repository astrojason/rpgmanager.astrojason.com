import { describe, expect, it, vi } from 'vitest';
import { migrateImages, IMAGE_COLUMNS, type MigrateDeps } from '@/lib/migrateImages';

function makeDeps(rows: Record<string, Record<string, unknown>[]>, files: Record<string, Buffer | Error>) {
  const executed: { sql: string; args: unknown[] }[] = [];
  const uploaded: { path: string; contentType: string }[] = [];
  const processedFolders: string[] = [];
  const db = {
    execute: vi.fn(async (stmt: string | { sql: string; args?: unknown[] }) => {
      const sql = typeof stmt === 'string' ? stmt : stmt.sql;
      if (sql.startsWith('SELECT')) {
        const table = /FROM (\w+)/.exec(sql)![1];
        return { rows: rows[table] ?? [] };
      }
      executed.push({ sql, args: (stmt as { args?: unknown[] }).args ?? [] });
      return { rows: [], rowsAffected: 1 };
    }),
  };
  const deps: MigrateDeps = {
    db: db as unknown as MigrateDeps['db'],
    readLocalFile: async (p) => {
      const f = files[p];
      if (!f) throw new Error(`ENOENT: ${p}`);
      if (f instanceof Error) throw f;
      return f;
    },
    processImage: async (data, _ct, folder) => {
      processedFolders.push(folder);
      return { data: Buffer.from(data.subarray(0, Math.max(1, Math.floor(data.length / 2)))), contentType: 'image/webp', ext: 'webp' };
    },
    upload: async (path, _data, contentType) => {
      uploaded.push({ path, contentType });
      return `https://cdn.test/${path}`;
    },
  };
  return { deps, executed, uploaded, processedFolders };
}

describe('migrateImages', () => {
  it('covers every image column in the app', () => {
    const cols = IMAGE_COLUMNS.map(c => `${c.table}.${c.column}`).sort();
    expect(cols).toEqual([
      'deities.image', 'factions.image', 'items.image', 'locations.mapImg', 'npcs.image', 'pcs.gif', 'pcs.image',
    ]);
  });

  it('uploads local /images paths and rewrites the row', async () => {
    const { deps, executed, uploaded } = makeDeps(
      { npcs: [{ id: 7, image: '/images/npcs/bob.png' }] },
      { 'images/npcs/bob.png': Buffer.from('x') },
    );
    const report = await migrateImages(deps, { apply: true });
    expect(uploaded).toEqual([{ path: 'npcs/bob.webp', contentType: 'image/webp' }]);
    expect(executed).toEqual([{ sql: 'UPDATE npcs SET image=? WHERE id=?', args: ['https://cdn.test/npcs/bob.webp', 7] }]);
    expect(report.migrated).toBe(1);
    expect(report.failures).toEqual([]);
  });

  it('dry run uploads and writes nothing', async () => {
    const { deps, executed, uploaded } = makeDeps(
      { npcs: [{ id: 7, image: '/images/npcs/bob.png' }] },
      { 'images/npcs/bob.png': Buffer.from('x') },
    );
    const report = await migrateImages(deps, { apply: false });
    expect(uploaded).toEqual([]);
    expect(executed).toEqual([]);
    expect(report.migrated).toBe(1);
  });

  it('skips already-remote, empty and null values', async () => {
    const { deps, uploaded } = makeDeps(
      { npcs: [{ id: 1, image: 'https://x/y.png' }, { id: 2, image: '' }, { id: 3, image: null }] }, {},
    );
    const report = await migrateImages(deps, { apply: true });
    expect(uploaded).toEqual([]);
    expect(report.skipped).toBe(3);
  });

  it('uploads a file shared by several rows only once', async () => {
    const { deps, executed, uploaded } = makeDeps(
      { npcs: [{ id: 1, image: '/images/npcs/a.png' }, { id: 2, image: '/images/npcs/a.png' }] },
      { 'images/npcs/a.png': Buffer.from('x') },
    );
    await migrateImages(deps, { apply: true });
    expect(uploaded).toHaveLength(1);
    expect(executed).toHaveLength(2);
  });

  it('keeps going after a missing file, leaves that row alone, and reports the full error', async () => {
    const { deps, executed } = makeDeps(
      { npcs: [{ id: 1, image: '/images/npcs/gone.png' }, { id: 2, image: '/images/npcs/ok.png' }] },
      { 'images/npcs/ok.png': Buffer.from('x') },
    );
    const report = await migrateImages(deps, { apply: true });
    expect(executed.map(e => e.args[1])).toEqual([2]);
    expect(report.failures).toHaveLength(1);
    expect(report.failures[0]).toMatchObject({ table: 'npcs', id: 1, value: '/images/npcs/gone.png' });
    expect(report.failures[0].error).toContain('ENOENT');
  });

  it('reports an unsupported extension as a failure', async () => {
    const { deps } = makeDeps({ npcs: [{ id: 1, image: '/images/npcs/a.bmp' }] }, { 'images/npcs/a.bmp': Buffer.from('x') });
    const report = await migrateImages(deps, { apply: true });
    expect(report.failures[0].error).toMatch(/unsupported/i);
  });

  it('processes each image for its folder and reports before/after sizes', async () => {
    const { deps, processedFolders } = makeDeps(
      { npcs: [{ id: 1, image: '/images/npcs/a.png' }] },
      { 'images/npcs/a.png': Buffer.alloc(1000) },
    );
    const report = await migrateImages(deps, { apply: false });
    expect(processedFolders).toEqual(['npcs']);
    expect(report.bytesBefore).toBe(1000);
    expect(report.bytesAfter).toBe(500);
  });

  it('maps location maps into the maps folder', async () => {
    const { deps, uploaded } = makeDeps(
      { locations: [{ id: 1, mapImg: '/images/maps/m.jpg' }] },
      { 'images/maps/m.jpg': Buffer.from('x') },
    );
    await migrateImages(deps, { apply: true });
    expect(uploaded[0]).toEqual({ path: 'maps/m.webp', contentType: 'image/webp' });
  });
});
