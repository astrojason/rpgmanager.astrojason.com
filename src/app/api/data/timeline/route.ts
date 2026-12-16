import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, readRoute, editRoute, deleteHandler, deleteRow } from '@/lib/apiHelpers';

// Interface for timeline event data
interface TimelineEvent { id: string; title: string; date: string; description: string; category?: string; gm_notes?: string }
const TABLE = 'timeline';

export async function GET(request?: NextRequest) {
    return readRoute(request, 'Error reading Timeline file:', 'Failed to load Timeline', async (role) => {
        const db = getDb();
        const res = await db.execute(`SELECT * FROM ${TABLE}`);
        const data = res.rows.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            title: sanitizeText(r.title),
            date: sanitizeText(r.date),
            description: sanitizeText(r.description),
            category: sanitizeOptionalText(r.category),
            gm_notes: sanitizeOptionalText(r.gm_notes)
        }));
        return NextResponse.json(filterForRole(data, role));
    });
}

export async function POST(request: NextRequest) {
    return editRoute(request, 'Error creating Timeline event:', 'Failed to create Timeline event', async () => {
        const db = getDb();
        const e = await request.json();
        const res = await db.execute({ sql: `INSERT INTO ${TABLE} (title,date,description,category,gm_notes) VALUES (?,?,?,?,?)`, args: [e.title, e.date, e.description, e.category ?? null, e.gm_notes ?? null] });
        const newId = Number(res.lastInsertRowid ?? 0);
        return NextResponse.json({ success: true, data: { ...e, id: String(newId) } });
    });
}

export async function PUT(request: NextRequest) {
    return editRoute(request, 'Error updating Timeline event:', 'Failed to update Timeline event', async () => {
        const db = getDb();
        const e: TimelineEvent = await request.json();
        const res = await db.execute({ sql: `UPDATE ${TABLE} SET title=?,date=?,description=?,category=?,gm_notes=? WHERE id=?`, args: [e.title, e.date, e.description, e.category ?? null, e.gm_notes ?? null, Number(e.id)] });
        if ((res.rowsAffected ?? 0) === 0) return notFound('Timeline event not found');
        return NextResponse.json({ success: true, data: e });
    });
}

export const DELETE = deleteHandler({
  idRequiredMessage: 'Timeline event ID is required',
  notFoundMessage: 'Timeline event not found',
  logLabel: 'Error deleting Timeline event:',
  failureMessage: 'Failed to delete Timeline event',
  remove: (db, id) => deleteRow(db, TABLE, Number(id)),
});
