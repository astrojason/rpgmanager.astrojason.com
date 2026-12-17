import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, readRoute, editRoute, deleteHandler, deleteRow } from '@/lib/apiHelpers';

interface LoreEntry { id: string; title: string; category?: string; content: string; hidden?: boolean; gm_notes?: string }
const TABLE = 'lore';

export async function GET(request?: NextRequest) {
  return readRoute(request, 'Error reading Lore:', 'Failed to load Lore', async (role) => {
    const db = getDb();
    const res = await db.execute(`SELECT * FROM ${TABLE}`);
    const data = res.rows.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      title: sanitizeText(r.title),
      category: sanitizeOptionalText(r.category),
      content: sanitizeText(r.content),
      hidden: !!r.hidden,
      gm_notes: sanitizeOptionalText(r.gm_notes),
    }));
    return NextResponse.json(filterForRole(data, role));
  });
}

export async function POST(request: NextRequest) {
  return editRoute(request, 'Error creating Lore entry:', 'Failed to create Lore entry', async () => {
    const db = getDb();
    const e = await request.json();
    const res = await db.execute({
      sql: `INSERT INTO ${TABLE} (title,category,content,hidden,gm_notes) VALUES (?,?,?,?,?)`,
      args: [e.title, e.category ?? null, e.content, e.hidden ? 1 : 0, e.gm_notes ?? null],
    });
    const newId = Number(res.lastInsertRowid ?? 0);
    return NextResponse.json({ success: true, data: { ...e, id: String(newId) } });
  });
}

export async function PUT(request: NextRequest) {
  return editRoute(request, 'Error updating Lore entry:', 'Failed to update Lore entry', async () => {
    const db = getDb();
    const e: LoreEntry = await request.json();
    const res = await db.execute({
      sql: `UPDATE ${TABLE} SET title=?,category=?,content=?,hidden=?,gm_notes=? WHERE id=?`,
      args: [e.title, e.category ?? null, e.content, e.hidden ? 1 : 0, e.gm_notes ?? null, Number(e.id)],
    });
    if ((res.rowsAffected ?? 0) === 0) return notFound('Lore entry not found');
    return NextResponse.json({ success: true, data: e });
  });
}

export const DELETE = deleteHandler({
  idRequiredMessage: 'Lore entry ID is required',
  notFoundMessage: 'Lore entry not found',
  logLabel: 'Error deleting Lore entry:',
  failureMessage: 'Failed to delete Lore entry',
  remove: (db, id) => deleteRow(db, TABLE, Number(id)),
});
