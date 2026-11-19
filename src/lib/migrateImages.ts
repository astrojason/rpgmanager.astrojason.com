import type { Client } from '@libsql/client';
import { basename, extname } from 'path';
import type { ProcessedImage } from '@/lib/imageProcess';

export const IMAGE_COLUMNS = [
  { table: 'npcs', column: 'image', folder: 'npcs' },
  { table: 'pcs', column: 'image', folder: 'pcs' },
  { table: 'pcs', column: 'gif', folder: 'pcs' },
  { table: 'deities', column: 'image', folder: 'deities' },
  { table: 'factions', column: 'image', folder: 'factions' },
  { table: 'items', column: 'image', folder: 'items' },
  { table: 'locations', column: 'mapImg', folder: 'maps' },
] as const;

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

export interface MigrateDeps {
  db: Pick<Client, 'execute'>;
  /** Reads a file relative to `public/`, e.g. "images/npcs/bob.png". */
  readLocalFile: (publicRelativePath: string) => Promise<Buffer>;
  processImage: (data: Buffer, contentType: string, folder: string) => Promise<ProcessedImage>;
  upload: (storagePath: string, data: Buffer, contentType: string) => Promise<string>;
}

export interface MigrateFailure {
  table: string;
  column: string;
  id: unknown;
  value: string;
  error: string;
}

export interface MigrateReport {
  migrated: number;
  skipped: number;
  failures: MigrateFailure[];
  /** Local files that rows point at, in the order they were first seen. */
  files: string[];
  /** Total size of the distinct local files vs. what they become after processing. */
  bytesBefore: number;
  bytesAfter: number;
}

const LOCAL_PATH = /^\/?images\//;

/**
 * Moves images referenced as local `/images/...` paths into Firebase Storage and rewrites the
 * DB rows to the new URLs. Failures are collected (never swallowed) and the affected row is
 * left unchanged, so the run can be repeated after fixing them.
 */
export async function migrateImages(deps: MigrateDeps, opts: { apply: boolean }): Promise<MigrateReport> {
  const report: MigrateReport = { migrated: 0, skipped: 0, failures: [], files: [], bytesBefore: 0, bytesAfter: 0 };
  const done = new Map<string, { url?: string }>();

  for (const { table, column, folder } of IMAGE_COLUMNS) {
    const res = await deps.db.execute(`SELECT id, ${column} FROM ${table}`);
    for (const row of res.rows) {
      const value = row[column] == null ? '' : String(row[column]).trim();
      if (!LOCAL_PATH.test(value)) {
        report.skipped++;
        continue;
      }
      try {
        const rel = value.replace(/^\//, '');
        const ext = extname(rel).toLowerCase();
        const contentType = CONTENT_TYPES[ext];
        if (!contentType) throw new Error(`Unsupported image type "${ext || 'none'}" for ${value}`);

        const key = `${folder}/${rel}`;
        let entry = done.get(key);
        if (!entry) {
          const original = await deps.readLocalFile(rel);
          const processed = await deps.processImage(original, contentType, folder);
          report.files.push(rel);
          report.bytesBefore += original.length;
          report.bytesAfter += processed.data.length;
          const webpName = `${basename(rel, extname(rel))}.${processed.ext}`;
          entry = {};
          if (opts.apply) entry.url = await deps.upload(`${folder}/${webpName}`, processed.data, processed.contentType);
          done.set(key, entry);
        }
        if (opts.apply) {
          if (!entry.url) throw new Error(`No upload URL for ${value}`);
          await deps.db.execute({ sql: `UPDATE ${table} SET ${column}=? WHERE id=?`, args: [entry.url, row.id as number | string] });
        }
        report.migrated++;
      } catch (e) {
        report.failures.push({
          table, column, id: row.id, value,
          error: e instanceof Error ? (e.stack ?? e.message) : String(e),
        });
      }
    }
  }
  return report;
}
