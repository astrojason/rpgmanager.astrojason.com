import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { isPrivilegedRole, safeJsonParse, parseJsonArray, readRoute, editRoute, readSingleton, upsertSingleton } from '@/lib/apiHelpers';

const TABLE = 'calendar';

export async function GET(request?: NextRequest) {
  return readRoute(request, 'Error reading Calendar file:', 'Failed to load Calendar', async (role) => {
    return readSingleton(getDb(), TABLE, (r) => {
      const events = parseJsonArray<{ dmOnly?: boolean }>(r.events);
      const data = {
        name: r.name ?? '',
        description: r.description ?? '',
        showIntercalarySeparately: !!r.showIntercalarySeparately,
        current: { day: Number(r.current_day ?? 0), month: Number(r.current_month ?? 0), year: Number(r.current_year ?? 0) },
        static: safeJsonParse(r.static, {}),
        events: isPrivilegedRole(role) ? events : events.filter(e => !e.dmOnly),
        categories: parseJsonArray(r.categories),
      };
      return data;
    });
  });
}

export async function PUT(request: NextRequest) {
  return editRoute(request, 'Error updating Calendar:', 'Failed to update Calendar', async () => {
    const db = getDb();
    const body = await request.json();
    const payload = {
      name: body.name ?? null,
      description: body.description ?? null,
      showIntercalarySeparately: body.showIntercalarySeparately ? 1 : 0,
      current_day: Number(body.current?.day ?? 0),
      current_month: Number(body.current?.month ?? 0),
      current_year: Number(body.current?.year ?? 0),
      static: JSON.stringify(body.static ?? {}),
      events: JSON.stringify(body.events ?? []),
      categories: JSON.stringify(body.categories ?? []),
    };
    await upsertSingleton(db, TABLE, payload);
    return NextResponse.json({ success: true, data: body });
  });
}
