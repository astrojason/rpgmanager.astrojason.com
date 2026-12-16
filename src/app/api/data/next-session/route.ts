import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { parseJsonArray, readRoute, editRoute, readSingleton, upsertSingleton } from '@/lib/apiHelpers';

const TABLE = 'next_session';

export async function GET(request?: NextRequest) {
  return readRoute(request, 'Error reading Next Session file:', 'Failed to load Next Session data', async () => {
    return readSingleton(getDb(), TABLE, (r) => {
      const data = {
        date: r.date ?? '',
        agenda: r.agenda ?? '',
        reminders: parseJsonArray(r.reminders),
        currentGameDate: r.currentGameDate ?? '',
        location: r.location ?? undefined,
        notes: r.notes ?? undefined,
        lastUpdated: r.lastUpdated ?? undefined,
        isSkipped: !!r.isSkipped,
        skipReason: r.skipReason ?? undefined,
      };
      return data;
    });
  });
}

export async function PUT(request: NextRequest) {
  return editRoute(request, 'Error updating Next Session:', 'Failed to update Next Session', async () => {
    const db = getDb();
    const body = await request.json();
    const payload = {
      date: body.date ?? null,
      agenda: body.agenda ?? null,
      reminders: JSON.stringify(body.reminders ?? []),
      currentGameDate: body.currentGameDate ?? null,
      location: body.location ?? null,
      notes: body.notes ?? null,
      lastUpdated: body.lastUpdated ?? null,
      isSkipped: body.isSkipped ? 1 : 0,
      skipReason: body.skipReason ?? null,
    };
    await upsertSingleton(db, TABLE, payload);
    return NextResponse.json({ success: true, data: body });
  });
}
