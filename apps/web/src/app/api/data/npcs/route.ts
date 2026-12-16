import { NextRequest, NextResponse } from 'next/server';
import { NPC } from '@/types/interfaces';
import { getDb } from '@/lib/turso';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { isPrivilegedRole, filterForRole, notFound, notesPatchHandler, parseJsonArray, readRoute, editRoute, deleteHandler, groupIds, inTransaction } from '@/lib/apiHelpers';
import { ServerUserRole } from '@/lib/apiAuth';

const TABLE = 'npcs';
const JUNCTION = 'npc_factions';
const LINKED = 'npc_linked_npcs';

/**
 * The real `name` is only for DM/admin eyes when nameHidden/hide_name is set — display_name
 * (or aka) is the public-facing substitute. Client code picks which to render, but the real
 * name must never reach a non-privileged client in the first place.
 */
function maskHiddenNames(npcs: NPC[], role: ServerUserRole): NPC[] {
    if (isPrivilegedRole(role)) return npcs;
    return npcs.map(n => (n.nameHidden || n.hide_name) ? { ...n, name: undefined } : n);
}

/** NPC links are stored once but read from both ends. */
function linkBothWays(rows: unknown[]): Map<string, string[]> {
    const linked = new Map<string, Set<string>>();
    const add = (from: string, to: string) => linked.set(from, (linked.get(from) ?? new Set()).add(to));
    for (const row of rows as Record<string, unknown>[]) {
        const from = String(row.npc_id);
        const to = String(row.linked_npc_id);
        add(from, to);
        add(to, from);
    }
    return new Map([...linked].map(([id, ids]) => [id, [...ids]]));
}

/** Column values in the order shared by the INSERT and UPDATE statements. */
function npcColumns(body: NPC) {
    const aka = Array.isArray(body.aka) ? (body.aka as unknown as string[]).join(', ') : body.aka;
    return [
        body.name ?? null,
        aka ?? null,
        body.display_name ?? null,
        body.pronunciation ?? null,
        body.race ?? null,
        body.gender ?? null,
        body.location ?? null,
        body.status ?? null,
        body.description ?? null,
        body.background ?? null,
        body.roleplaying_notes ?? null,
        body.image ?? null,
        body.hidden ? 1 : 0,
        body.nameHidden ? 1 : 0,
        body.hide_name ? 1 : 0,
        JSON.stringify(body.notes ?? []),
        body.gm_notes ?? null,
    ];
}

type Transaction = Parameters<Parameters<typeof inTransaction>[1]>[0];

async function insertPairs(tx: Transaction, table: string, column: string, npcId: number, ids: unknown) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const placeholders = ids.map(() => '(?,?)').join(',');
    await tx.execute({ sql: `INSERT OR IGNORE INTO ${table} (npc_id,${column}) VALUES ${placeholders}`, args: ids.flatMap(id => [npcId, id]) });
}

function rowToNPC(row: Record<string, unknown>, factions: string[], linked_npcs: string[]): NPC {
    return {
        id: String(row.id),
        name: sanitizeOptionalText(row.name),
        aka: sanitizeOptionalText(row.aka),
        display_name: sanitizeOptionalText(row.display_name),
        pronunciation: sanitizeText(row.pronunciation),
        race: sanitizeText(row.race),
        gender: sanitizeText(row.gender),
        location: sanitizeText(row.location),
        status: sanitizeText(row.status),
        factions,
        description: sanitizeText(row.description),
        background: sanitizeOptionalText(row.background),
        roleplaying_notes: sanitizeOptionalText(row.roleplaying_notes),
        image: sanitizeOptionalText(row.image),
        hidden: row.hidden ? true : false,
        nameHidden: row.nameHidden ? true : false,
        hide_name: row.hide_name ? true : false,
        notes: parseJsonArray(row.notes),
        gm_notes: sanitizeOptionalText(row.gm_notes),
        linked_npcs,
    };
}

export async function GET(request?: NextRequest) {
    return readRoute(request, 'Error loading NPCs:', 'Failed to load NPCs', async (role) => {
        const db = getDb();
        const [base, jf, jl] = await db.batch([
            `SELECT * FROM ${TABLE}`,
            `SELECT npc_id, faction_id FROM ${JUNCTION}`,
            `SELECT npc_id, linked_npc_id FROM ${LINKED}`,
        ], "read");
        const factionMap = groupIds(jf.rows, 'npc_id', 'faction_id');
        const linkedMap = linkBothWays(jl.rows);
        const out = (base.rows as Record<string, unknown>[]).map((row) =>
            rowToNPC(row, factionMap.get(String(row.id)) ?? [], linkedMap.get(String(row.id)) ?? []));
        return NextResponse.json(maskHiddenNames(filterForRole(out, role), role));
    });
}

export async function POST(request: NextRequest) {
    return editRoute(request, 'Error creating NPC:', 'Failed to create NPC', async () => {
        const body: NPC = await request.json();
        let newId = 0;
        await inTransaction(getDb(), async (tx) => {
            const res = await tx.execute({
                sql: `INSERT INTO ${TABLE} (name,aka,display_name,pronunciation,race,gender,location,status,description,background,roleplaying_notes,image,hidden,nameHidden,hide_name,notes,gm_notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
                args: npcColumns(body),
            });
            newId = Number(res.lastInsertRowid ?? 0);
            await insertPairs(tx, JUNCTION, 'faction_id', newId, body.factions);
            await insertPairs(tx, LINKED, 'linked_npc_id', newId, body.linked_npcs);
            return true;
        });
        return NextResponse.json({ success: true, data: { ...body, id: String(newId) } });
    });
}

export async function PUT(request: NextRequest) {
    return editRoute(request, 'Error updating NPC:', 'Failed to update NPC', async () => {
        const body: NPC = await request.json();
        const idNum = Number(body.id);
        const found = await inTransaction(getDb(), async (tx) => {
            const res = await tx.execute({
                sql: `UPDATE ${TABLE} SET name=?,aka=?,display_name=?,pronunciation=?,race=?,gender=?,location=?,status=?,description=?,background=?,roleplaying_notes=?,image=?,hidden=?,nameHidden=?,hide_name=?,notes=?,gm_notes=? WHERE id=?`,
                args: [...npcColumns(body), idNum],
            });
            if ((res.rowsAffected ?? 0) === 0) return false;
            await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE npc_id=?`, args: [idNum] });
            await insertPairs(tx, JUNCTION, 'faction_id', idNum, body.factions);
            await tx.execute({ sql: `DELETE FROM ${LINKED} WHERE npc_id=?`, args: [idNum] });
            await insertPairs(tx, LINKED, 'linked_npc_id', idNum, body.linked_npcs);
            return true;
        });
        if (!found) return notFound('NPC not found');
        return NextResponse.json({ success: true, data: body });
    });
}

export const PATCH = notesPatchHandler({
    table: TABLE,
    idRequiredMessage: 'NPC ID is required',
    notFoundMessage: 'NPC not found',
    updateFailedMessage: 'Failed to update NPC notes',
    logLabel: 'Error updating NPC notes:',
});

export const DELETE = deleteHandler({
  idRequiredMessage: 'NPC ID is required',
  notFoundMessage: 'NPC not found',
  logLabel: 'Error deleting NPC:',
  failureMessage: 'Failed to delete NPC',
  remove: (db, id) => inTransaction(db, async (tx) => {
    const idNum = Number(id);
    await tx.execute({ sql: `DELETE FROM ${JUNCTION} WHERE npc_id=?`, args: [idNum] });
    await tx.execute({ sql: `DELETE FROM ${LINKED} WHERE npc_id=? OR linked_npc_id=?`, args: [idNum, idNum] });
    const res = await tx.execute({ sql: `DELETE FROM ${TABLE} WHERE id=?`, args: [idNum] });
    return (res.rowsAffected ?? 0) > 0;
  }),
});
