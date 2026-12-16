import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { readRoute, editRoute, readSingleton, upsertSingleton } from '@/lib/apiHelpers';

const TABLE = 'campaign_chapter';

export async function GET(request?: NextRequest) {
  return readRoute(request, 'Error reading Campaign Chapter:', 'Failed to load Campaign Chapter data', async () => {
    return readSingleton(getDb(), TABLE, (r) => {
      const data = {
        title: r.title ?? '',
        arc: r.arc ?? '',
        lastUpdated: r.lastUpdated ?? undefined,
      };
      return data;
    });
  });
}

export async function PUT(request: NextRequest) {
  return editRoute(request, 'Error updating Campaign Chapter:', 'Failed to update Campaign Chapter', async () => {
    const db = getDb();
    const body = await request.json();
    const payload = {
      title: body.title ?? null,
      arc: body.arc ?? null,
      lastUpdated: body.lastUpdated ?? null,
    };
    await upsertSingleton(db, TABLE, payload);
    return NextResponse.json({ success: true, data: body });
  });
}
