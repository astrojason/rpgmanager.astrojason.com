#!/usr/bin/env tsx
/**
 * Moves the images in public/images (referenced from the DB as /images/...) into Firebase
 * Storage and rewrites the DB rows to the new URLs.
 *
 *   npx tsx scripts/migrate-images-to-storage.ts           # dry run: reports only
 *   npx tsx scripts/migrate-images-to-storage.ts --apply   # upload + update the DB
 *
 * Each image is resized (800px portraits, 1600px maps) and re-encoded as WebP first; animated
 * GIFs become animated WebPs.
 *
 * Safe to re-run: already-uploaded objects are reused and rows that no longer point at
 * /images/ are skipped. Local files are never deleted.
 */
import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { createClient } from '@libsql/client';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: resolve(process.cwd(), '.env.local') });

async function main() {
  const apply = process.argv.includes('--apply');
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error('TURSO_DATABASE_URL is not set');
  const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  // Imported after env is loaded so the Firebase admin config sees it.
  const { migrateImages } = await import('../src/lib/migrateImages');
  const { uploadToStorage } = await import('../src/lib/storageUpload');
  const { processImage } = await import('../src/lib/imageProcess');

  const report = await migrateImages(
    {
      db,
      readLocalFile: (rel) => readFile(resolve(process.cwd(), 'public', rel)),
      processImage,
      upload: (path, data, contentType) => uploadToStorage(path, data, contentType, { reuseExisting: true }),
    },
    { apply },
  );

  console.log(`${apply ? 'APPLIED' : 'DRY RUN'}: ${report.migrated} reference(s) ${apply ? 'migrated' : 'would be migrated'}, ${report.skipped} skipped`);
  const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
  console.log(`${report.files.length} distinct local file(s): ${mb(report.bytesBefore)}MB -> ${mb(report.bytesAfter)}MB after resize/WebP`);
  for (const f of report.failures) {
    console.error(`\nFAILED ${f.table}.${f.column} id=${String(f.id)} value=${f.value}\n${f.error}`);
  }
  if (report.failures.length) {
    console.error(`\n${report.failures.length} failure(s). Those rows were left unchanged.`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
