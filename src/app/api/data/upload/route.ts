import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getStorage } from 'firebase-admin/storage';
import { verifyRequestAuth } from '@/lib/apiAuth';
import { getAdminApp } from '@/lib/firebaseAdmin';
import { isPrivilegedRole } from '@/lib/apiHelpers';

// Hosting platforms cap request bodies (~4.5MB on Vercel), so stay under that.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// SVG is deliberately excluded: it can carry scripts.
const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export const UPLOAD_FOLDERS = ['npcs', 'pcs', 'deities', 'factions', 'items', 'maps'] as const;

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  const authResult = await verifyRequestAuth(request);
  if ('errorResponse' in authResult) return authResult.errorResponse;
  if (!isPrivilegedRole(authResult.user?.role ?? null)) return fail('Forbidden', 403);

  try {
    const form = await request.formData();
    const file = form.get('file');
    const folder = String(form.get('folder') ?? '');

    if (!(file instanceof File)) return fail('No file was provided (expected form field "file")', 400);
    if (!(UPLOAD_FOLDERS as readonly string[]).includes(folder)) {
      return fail(`Invalid folder "${folder}". Expected one of: ${UPLOAD_FOLDERS.join(', ')}`, 400);
    }
    const ext = EXTENSIONS[file.type];
    if (!ext) {
      return fail(`Unsupported file type "${file.type || 'unknown'}". Allowed: ${Object.keys(EXTENSIONS).join(', ')}`, 415);
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return fail(`File is ${(file.size / 1024 / 1024).toFixed(1)}MB; the limit is ${MAX_UPLOAD_BYTES / 1024 / 1024}MB`, 413);
    }

    const bucket = getStorage(getAdminApp()).bucket(
      process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
    );
    const path = `${folder}/${randomUUID()}.${ext}`;
    const token = randomUUID();
    await bucket.file(path).save(Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      resumable: false,
      metadata: {
        cacheControl: 'public, max-age=31536000, immutable',
        metadata: { firebaseStorageDownloadTokens: token },
      },
    });

    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
    return NextResponse.json({ url });
  } catch (error) {
    console.error('POST /api/data/upload failed', error);
    return fail(`Upload failed: ${error instanceof Error ? error.message : String(error)}`, 500);
  }
}
