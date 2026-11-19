import { randomUUID } from 'crypto';
import { getStorage } from 'firebase-admin/storage';
import { getAdminApp } from '@/lib/firebaseAdmin';

function getBucket() {
  return getStorage(getAdminApp()).bucket(
    process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
  );
}

function downloadUrl(bucketName: string, path: string, token: string) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

/**
 * Stores `data` at `path` in the Firebase Storage bucket and returns a long-lived public
 * download URL. With `reuseExisting`, an object already at `path` is left untouched and its
 * existing URL returned, which makes bulk migrations safe to re-run.
 */
export async function uploadToStorage(
  path: string,
  data: Buffer,
  contentType: string,
  options: { reuseExisting?: boolean } = {}
): Promise<string> {
  const bucket = getBucket();
  const file = bucket.file(path);

  if (options.reuseExisting) {
    const [exists] = await file.exists();
    if (exists) {
      const [meta] = await file.getMetadata();
      const token = String(meta.metadata?.firebaseStorageDownloadTokens ?? '').split(',')[0];
      if (!token) throw new Error(`Existing object ${path} has no download token; delete it in the console and re-run`);
      return downloadUrl(bucket.name, path, token);
    }
  }

  const token = randomUUID();
  await file.save(data, {
    contentType,
    resumable: false,
    metadata: {
      cacheControl: 'public, max-age=31536000, immutable',
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });
  return downloadUrl(bucket.name, path, token);
}
