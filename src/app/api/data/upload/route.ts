import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { verifyRequestAuth } from '@/lib/apiAuth';
import { uploadToStorage } from '@/lib/storageUpload';
import { processImage } from '@/lib/imageProcess';
import { isPrivilegedRole } from '@/lib/apiHelpers';

// Hosting platforms cap request bodies (~4.5MB on Vercel), so stay under that.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// SVG is deliberately excluded: it can carry scripts.
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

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
    if (!ALLOWED_TYPES.includes(file.type)) {
      return fail(`Unsupported file type "${file.type || 'unknown'}". Allowed: ${ALLOWED_TYPES.join(', ')}`, 415);
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return fail(`File is ${(file.size / 1024 / 1024).toFixed(1)}MB; the limit is ${MAX_UPLOAD_BYTES / 1024 / 1024}MB`, 413);
    }

    let processed;
    try {
      processed = await processImage(Buffer.from(await file.arrayBuffer()), file.type, folder);
    } catch (e) {
      return fail(e instanceof Error ? e.message : String(e), 415);
    }
    const url = await uploadToStorage(`${folder}/${randomUUID()}.${processed.ext}`, processed.data, processed.contentType);
    return NextResponse.json({ url });
  } catch (error) {
    console.error('POST /api/data/upload failed', error);
    return fail(`Upload failed: ${error instanceof Error ? error.message : String(error)}`, 500);
  }
}
