import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { verifyRequestAuth } from '@/lib/apiAuth';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, requireId, withErrorHandling, parseJsonArray } from '@/lib/apiHelpers';

// Ensure Node.js runtime and disable caching for fresh reads/writes
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Generic interface for items with id
const TABLE = 'pcs';
const JUNCTION = 'pc_factions';

function rowToPC(row: Record<string, unknown>, factions: string[]) {
  return {
    id: String(row.id),
    name: sanitizeText(row.name),
    nickname: sanitizeOptionalText(row.nickname),
    race: sanitizeText(row.race),
    hometown: sanitizeText(row.hometown),
    status: sanitizeText(row.status),
    class: sanitizeText(row.class),
    image: sanitizeOptionalText(row.image),
    gif: sanitizeOptionalText(row.gif),
    // Keep null instead of stringifying null/undefined so user mapping works
    player: row.player === null || row.player === undefined ? null : sanitizeText(row.player),
    gm_notes: sanitizeOptionalText(row.gm_notes),
    notes: parseJsonArray(row.notes),
    factions,
  };
}

export async function GET(request?: NextRequest) {
  const authResult = await verifyRequestAuth(request);
  if ("errorResponse" in authResult) return authResult.errorResponse;

  return withErrorHandling(async () => {
    const db = getDb();
    const [base, jf] = await db.batch([
      `SELECT * FROM ${TABLE}`,
      `SELECT pc_id, faction_id FROM ${JUNCTION}`,
    ], "read");
    const byPc = new Map<number, string[]>();
    for (const r of jf.rows as unknown[]) {
      const row = r as Record<string, unknown>;
      const pid = Number(row.pc_id);
      const fid = String(row.faction_id);
      if (!byPc.has(pid)) byPc.set(pid, []);
      byPc.get(pid)!.push(fid);
    }
    const out = (base.rows as unknown[]).map(r => rowToPC(r as Record<string, unknown>, byPc.get(Number((r as Record<string, unknown>).id)) ?? []));
    return NextResponse.json(filterForRole(out, authResult.user?.role ?? null));
  }, 'Error reading PCs file:', 'Failed to load PCs');
}

export async function POST(request: NextRequest) {
  const authResult = await verifyRequestAuth(request, { allowedRoles: ['admin', 'dm'] });
  if ("errorResponse" in authResult) return authResult.errorResponse;

  return withErrorHandling(async () => {
    const db = getDb();
    const body = await request.json();
    const factions: string[] = Array.isArray(body.factions) ? body.factions : [];
    const tx = await db.transaction('write');
    try {
      const res = await tx.execute({
        sql: `INSERT INTO ${TABLE} (name,nickname,race,hometown,status,class,image,gif,player,gm_notes,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        args: [body.name ?? null, body.nickname ?? null, body.race ?? null, body.hometown ?? null, body.status ?? null, body.class ?? null, body.image ?? null, body.gif ?? null, body.player ?? null, body.gm_notes ?? null, JSON.stringify(body.notes ?? [])]
      });
      const newId = Number(res.lastInsertRowid ?? 0);
      if (factions.length > 0) {
        const placeholders = factions.map(() => '(?,?)').join(',');
        await tx.execute({ sql: `INSERT OR IGNORE INTO ${JUNCTION} (pc_id,faction_id) VALUES ${placeholders}`, args: factions.flatMap(fid => [newId, fid]) });
      }
      await tx.commit();
      return NextResponse.json({ success: true, data: { ...body, id: String(newId) } });
    } catch (e) { await tx.rollback(); throw e; }
  }, 'Error creating PC:', 'Failed to create PC');
}

export async function PUT(request: NextRequest) {
  const authResult = await verifyRequestAuth(request, { allowedRoles: ['admin', 'dm'] });
  if ("errorResponse" in authResult) return authResult.errorResponse;

  return withErrorHandling(async () => {
    const db = getDb();
    const body = await request.json();
    const idNum = Number(body.id);
    const factions: string[] = Array.isArray(body.factions) ? body.factions : [];
    const tx = await db.transaction('write');
    try {
      const res = await tx.execute({
        sql: `UPDATE ${TABLE} SET name=?,nickname=?,race=?,hometown=?,status=?,class=?,image=?,gif=?,player=?,gm_notes=?,notes=? WHERE id=?`,
        args: [body.name ?? null, body.nickname ?? null, body.race ?? null, body.hometown ?? null, body.status ?? null, body.class ?? null, body.image ?? null, body.gif ?? null, body.player ?? null, body.gm_notes ?? null, JSON.stringify(body.notes ?? []), idNum]
      });
      if ((res.rowsAffected ?? 0) === 0) { await tx.rollback(); return notFound('PC not found'); }
      await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE pc_id=?`, args: [idNum] });
      if (factions.length > 0) {
        const placeholders = factions.map(() => '(?,?)').join(',');
        await tx.execute({ sql: `INSERT OR IGNORE INTO ${JUNCTION} (pc_id,faction_id) VALUES ${placeholders}`, args: factions.flatMap(fid => [idNum, fid]) });
      }
      await tx.commit();
      return NextResponse.json({ success: true, data: body });
    } catch (e) { await tx.rollback(); throw e; }
  }, 'Error updating PC:', 'Failed to update PC');
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    return NextResponse.json({ error: `Invalid JSON in request body: ${error instanceof Error ? error.message : String(error)}` }, { status: 400 });
  }

  // Notes-only update: any authenticated user
  if (!Array.isArray(body)) {
    const authResult = await verifyRequestAuth(request);
    if ("errorResponse" in authResult) return authResult.errorResponse;

    try {
      const db = getDb();
      const { id, notes } = body as { id?: string; notes?: unknown[] };
      if (!id) return NextResponse.json({ error: 'PC ID is required' }, { status: 400 });

      const res = await db.execute({
        sql: `UPDATE ${TABLE} SET notes=? WHERE id=?`,
        args: [JSON.stringify(notes ?? []), Number(id)],
      });
      if ((res.rowsAffected ?? 0) === 0) return NextResponse.json({ error: 'PC not found' }, { status: 404 });
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error updating PC notes:', error);
      return NextResponse.json({ error: 'Failed to update PC notes' }, { status: 500 });
    }
  }

  // Bulk update: admin/DM only
  const authResult = await verifyRequestAuth(request, { allowedRoles: ['admin', 'dm'] });
  if ("errorResponse" in authResult) return authResult.errorResponse;

  try {
    const db = getDb();
    const pcsArray = body as Record<string, any>[];
    const tx = await db.transaction('write');
    try {
      for (const pc of pcsArray) {
        const idNum = Number(pc.id);
        const factions: string[] = Array.isArray(pc.factions) ? pc.factions : [];
        const res = await tx.execute({
          sql: `UPDATE ${TABLE} SET name=?,nickname=?,race=?,hometown=?,status=?,class=?,image=?,gif=?,player=?,gm_notes=? WHERE id=?`,
          args: [pc.name ?? null, pc.nickname ?? null, pc.race ?? null, pc.hometown ?? null, pc.status ?? null, pc.class ?? null, pc.image ?? null, pc.gif ?? null, pc.player ?? null, pc.gm_notes ?? null, idNum]
        });
        if ((res.rowsAffected ?? 0) === 0) {
          const ins = await tx.execute({ sql: `INSERT INTO ${TABLE} (name,nickname,race,hometown,status,class,image,gif,player,gm_notes) VALUES (?,?,?,?,?,?,?,?,?,?)`, args: [pc.name ?? null, pc.nickname ?? null, pc.race ?? null, pc.hometown ?? null, pc.status ?? null, pc.class ?? null, pc.image ?? null, pc.gif ?? null, pc.player ?? null, pc.gm_notes ?? null] });
          pc.id = String(Number(ins.lastInsertRowid ?? 0));
        }
        const useId = Number(pc.id);
        await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE pc_id=?`, args: [useId] });
        if (factions.length > 0) {
          const placeholders = factions.map(() => '(?,?)').join(',');
          await tx.execute({ sql: `INSERT OR IGNORE INTO ${JUNCTION} (pc_id,faction_id) VALUES ${placeholders}`, args: factions.flatMap((fid: string) => [useId, fid]) });
        }
      }
      await tx.commit();
    } catch (e) { await tx.rollback(); throw e; }
    return NextResponse.json({ success: true, data: pcsArray });
  } catch (error) {
    console.error('Error updating PCs array:', error);
    return NextResponse.json({ error: 'Failed to update PCs' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await verifyRequestAuth(request, { allowedRoles: ['admin', 'dm'] });
  if ("errorResponse" in authResult) return authResult.errorResponse;

  return withErrorHandling(async () => {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const idResult = requireId(searchParams, 'PC ID is required');
    if ('error' in idResult) return idResult.error;
    const idNum = Number(idResult.id);

    // Use transaction to ensure junction table records are deleted atomically
    const tx = await db.transaction('write');
    try {
      // Delete junction table entries first
      await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE pc_id=?`, args: [idNum] });

      // Then delete the PC
      const res = await tx.execute({ sql: `DELETE FROM ${TABLE} WHERE id=?`, args: [idNum] });

      if ((res.rowsAffected ?? 0) === 0) {
        await tx.rollback();
        return notFound('PC not found');
      }

      await tx.commit();
      return NextResponse.json({ success: true });
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }, 'Error deleting PC:', 'Failed to delete PC');
}
