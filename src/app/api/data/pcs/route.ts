import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { verifyRequestAuth } from '@/lib/apiAuth';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, withErrorHandling, parseJsonArray, readRoute, editRoute, deleteHandler, groupIds, inTransaction } from '@/lib/apiHelpers';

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

const UPDATE_COLUMNS = 'name=?,nickname=?,race=?,hometown=?,status=?,class=?,image=?,gif=?,player=?,gm_notes=?';

type PCBody = Record<string, any>;
type Transaction = Parameters<Parameters<typeof inTransaction>[1]>[0];

/** Column values in the order shared by the INSERT and UPDATE statements (notes excluded). */
function pcColumns(pc: PCBody) {
  return [pc.name, pc.nickname, pc.race, pc.hometown, pc.status, pc.class, pc.image, pc.gif, pc.player, pc.gm_notes].map(value => value ?? null);
}

async function insertFactions(tx: Transaction, pcId: number, factions: unknown) {
  if (!Array.isArray(factions) || factions.length === 0) return;
  const placeholders = factions.map(() => '(?,?)').join(',');
  await tx.execute({ sql: `INSERT OR IGNORE INTO ${JUNCTION} (pc_id,faction_id) VALUES ${placeholders}`, args: factions.flatMap(fid => [pcId, fid]) });
}

async function replaceFactions(tx: Transaction, pcId: number, factions: unknown) {
  await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE pc_id=?`, args: [pcId] });
  await insertFactions(tx, pcId, factions);
}

/** Updates a PC from a bulk save, inserting it when the id is not in the table yet. */
async function saveFromBulk(tx: Transaction, pc: PCBody) {
  const res = await tx.execute({ sql: `UPDATE ${TABLE} SET ${UPDATE_COLUMNS} WHERE id=?`, args: [...pcColumns(pc), Number(pc.id)] });
  if ((res.rowsAffected ?? 0) === 0) {
    const ins = await tx.execute({ sql: `INSERT INTO ${TABLE} (name,nickname,race,hometown,status,class,image,gif,player,gm_notes) VALUES (?,?,?,?,?,?,?,?,?,?)`, args: pcColumns(pc) });
    pc.id = String(Number(ins.lastInsertRowid ?? 0));
  }
  await replaceFactions(tx, Number(pc.id), pc.factions);
}

export async function GET(request?: NextRequest) {
  return readRoute(request, 'Error reading PCs file:', 'Failed to load PCs', async (role) => {
    const db = getDb();
    const [base, jf] = await db.batch([
      `SELECT * FROM ${TABLE}`,
      `SELECT pc_id, faction_id FROM ${JUNCTION}`,
    ], "read");
    const byPc = groupIds(jf.rows, 'pc_id', 'faction_id');
    const out = (base.rows as Record<string, unknown>[]).map(row => rowToPC(row, byPc.get(String(row.id)) ?? []));
    return NextResponse.json(filterForRole(out, role));
  });
}

export async function POST(request: NextRequest) {
  return editRoute(request, 'Error creating PC:', 'Failed to create PC', async () => {
    const body = await request.json();
    let newId = 0;
    await inTransaction(getDb(), async (tx) => {
      const res = await tx.execute({
        sql: `INSERT INTO ${TABLE} (name,nickname,race,hometown,status,class,image,gif,player,gm_notes,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        args: [...pcColumns(body), JSON.stringify(body.notes ?? [])],
      });
      newId = Number(res.lastInsertRowid ?? 0);
      await insertFactions(tx, newId, body.factions);
      return true;
    });
    return NextResponse.json({ success: true, data: { ...body, id: String(newId) } });
  });
}

export async function PUT(request: NextRequest) {
  return editRoute(request, 'Error updating PC:', 'Failed to update PC', async () => {
    const body = await request.json();
    const idNum = Number(body.id);
    const found = await inTransaction(getDb(), async (tx) => {
      const res = await tx.execute({
        sql: `UPDATE ${TABLE} SET ${UPDATE_COLUMNS},notes=? WHERE id=?`,
        args: [...pcColumns(body), JSON.stringify(body.notes ?? []), idNum],
      });
      if ((res.rowsAffected ?? 0) === 0) return false;
      await replaceFactions(tx, idNum, body.factions);
      return true;
    });
    if (!found) return notFound('PC not found');
    return NextResponse.json({ success: true, data: body });
  });
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    return NextResponse.json({ error: `Invalid JSON in request body: ${error instanceof Error ? error.message : String(error)}` }, { status: 400 });
  }
  return Array.isArray(body)
    ? updatePCs(request, body as PCBody[])
    : updateNotes(request, body as { id?: string; notes?: unknown[] });
}

/** Notes-only update: any authenticated user. */
async function updateNotes(request: NextRequest, { id, notes }: { id?: string; notes?: unknown[] }) {
  const authResult = await verifyRequestAuth(request);
  if ("errorResponse" in authResult) return authResult.errorResponse;

  return withErrorHandling(async () => {
    if (!id) return NextResponse.json({ error: 'PC ID is required' }, { status: 400 });
    const res = await getDb().execute({ sql: `UPDATE ${TABLE} SET notes=? WHERE id=?`, args: [JSON.stringify(notes ?? []), Number(id)] });
    if ((res.rowsAffected ?? 0) === 0) return notFound('PC not found');
    return NextResponse.json({ success: true });
  }, 'Error updating PC notes:', 'Failed to update PC notes');
}

/** Bulk update: admin/DM only. */
async function updatePCs(request: NextRequest, pcs: PCBody[]) {
  return editRoute(request, 'Error updating PCs array:', 'Failed to update PCs', async () => {
    await inTransaction(getDb(), async (tx) => {
      for (const pc of pcs) await saveFromBulk(tx, pc);
      return true;
    });
    return NextResponse.json({ success: true, data: pcs });
  });
}

export const DELETE = deleteHandler({
  idRequiredMessage: 'PC ID is required',
  notFoundMessage: 'PC not found',
  logLabel: 'Error deleting PC:',
  failureMessage: 'Failed to delete PC',
  remove: (db, id) => inTransaction(db, async (tx) => {
    const idNum = Number(id);
    await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE pc_id=?`, args: [idNum] });
    const res = await tx.execute({ sql: `DELETE FROM ${TABLE} WHERE id=?`, args: [idNum] });
    return (res.rowsAffected ?? 0) > 0;
  }),
});
