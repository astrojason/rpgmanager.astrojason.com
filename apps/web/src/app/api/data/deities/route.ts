import { NextRequest, NextResponse } from 'next/server';
import { Deity } from '@/types/interfaces';
import { getDb } from '@/lib/turso';
import { safeImageSrc, sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, notesPatchHandler, parseJsonArray, readRoute, editRoute, deleteHandler, deleteWithLinks, replaceLinks, groupIds } from '@/lib/apiHelpers';

const TABLE = 'deities';

function replaceFollowers(db: ReturnType<typeof getDb>, deityId: number, npcs: string[], pcs: string[]) {
    return replaceLinks(db, 'deity_id', deityId, [
        ['deity_follower_npcs', 'npc_id', npcs.map(Number)],
        ['deity_follower_pcs', 'pc_id', pcs.map(Number)],
    ]);
}

export async function GET(request?: NextRequest) {
    return readRoute(request, 'Error reading Deities:', 'Failed to load Deities', async (role) => {
        const db = getDb();
        const [res, recapRows, questRows, npcRows, pcRows] = await db.batch([
            `SELECT * FROM ${TABLE}`,
            `SELECT deity_id, recap_id FROM recap_deities`,
            `SELECT deity_id, quest_id FROM quest_deities`,
            `SELECT deity_id, npc_id FROM deity_follower_npcs`,
            `SELECT deity_id, pc_id FROM deity_follower_pcs`,
        ], "read");

        const recapMap = groupIds(recapRows.rows, 'deity_id', 'recap_id');
        const questMap = groupIds(questRows.rows, 'deity_id', 'quest_id');
        const npcMap = groupIds(npcRows.rows, 'deity_id', 'npc_id');
        const pcMap = groupIds(pcRows.rows, 'deity_id', 'pc_id');

        const data: Deity[] = res.rows.map((r: Record<string, unknown>) => {
            const id = String(r.id);
            return {
                id,
                name: sanitizeText(r.name),
                pronunciation: sanitizeOptionalText(r.pronunciation),
                domain: sanitizeOptionalText(r.domain),
                alignment: sanitizeOptionalText(r.alignment),
                status: sanitizeOptionalText(r.status),
                description: sanitizeOptionalText(r.description),
                image: safeImageSrc(r.image),
                hidden: !!r.hidden,
                gm_notes: sanitizeOptionalText(r.gm_notes),
                notes: parseJsonArray(r.notes),
                tagged_recaps: recapMap.get(id) ?? [],
                tagged_quests: questMap.get(id) ?? [],
                symbol: sanitizeOptionalText(r.symbol),
                church: sanitizeOptionalText(r.church),
                garments: sanitizeOptionalText(r.garments),
                tenets: sanitizeOptionalText(r.tenets),
                lore: sanitizeOptionalText(r.lore),
                follower_npcs: npcMap.get(id) ?? [],
                follower_pcs: pcMap.get(id) ?? [],
            };
        });
        return NextResponse.json(filterForRole(data, role));
    });
}

export async function POST(request: NextRequest) {
    return editRoute(request, 'Error creating Deity:', 'Failed to create Deity', async () => {
        const db = getDb();
        const d: Deity = await request.json();
        const res = await db.execute({
            sql: `INSERT INTO ${TABLE} (name,pronunciation,domain,alignment,status,description,image,hidden,gm_notes,notes,symbol,church,garments,tenets,lore) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            args: [d.name, d.pronunciation ?? null, d.domain ?? null, d.alignment ?? null, d.status ?? null, d.description ?? null, d.image ?? null, d.hidden ? 1 : 0, d.gm_notes ?? null, JSON.stringify(d.notes ?? []), d.symbol ?? null, d.church ?? null, d.garments ?? null, d.tenets ?? null, d.lore ?? null],
        });
        const newId = Number(res.lastInsertRowid ?? 0);
        await replaceFollowers(db, newId, d.follower_npcs ?? [], d.follower_pcs ?? []);
        return NextResponse.json({ success: true, data: { ...d, id: String(newId) } });
    });
}

export async function PUT(request: NextRequest) {
    return editRoute(request, 'Error updating Deity:', 'Failed to update Deity', async () => {
        const db = getDb();
        const d: Deity = await request.json();
        const idNum = Number(d.id);
        const res = await db.execute({
            sql: `UPDATE ${TABLE} SET name=?,pronunciation=?,domain=?,alignment=?,status=?,description=?,image=?,hidden=?,gm_notes=?,notes=?,symbol=?,church=?,garments=?,tenets=?,lore=? WHERE id=?`,
            args: [d.name, d.pronunciation ?? null, d.domain ?? null, d.alignment ?? null, d.status ?? null, d.description ?? null, d.image ?? null, d.hidden ? 1 : 0, d.gm_notes ?? null, JSON.stringify(d.notes ?? []), d.symbol ?? null, d.church ?? null, d.garments ?? null, d.tenets ?? null, d.lore ?? null, idNum],
        });
        if ((res.rowsAffected ?? 0) === 0) return notFound('Deity not found');
        await replaceFollowers(db, idNum, d.follower_npcs ?? [], d.follower_pcs ?? []);
        return NextResponse.json({ success: true, data: d });
    });
}

export const PATCH = notesPatchHandler({
    table: TABLE,
    idRequiredMessage: 'Deity ID is required',
    notFoundMessage: 'Deity not found',
    updateFailedMessage: 'Failed to update deity notes',
    logLabel: 'Error updating deity notes:',
});

export const DELETE = deleteHandler({
  idRequiredMessage: 'Deity ID is required',
  notFoundMessage: 'Deity not found',
  logLabel: 'Error deleting Deity:',
  failureMessage: 'Failed to delete Deity',
  remove: (db, id) => deleteWithLinks(db, TABLE, Number(id), [
    ['recap_deities', 'deity_id'],
    ['quest_deities', 'deity_id'],
    ['deity_follower_npcs', 'deity_id'],
    ['deity_follower_pcs', 'deity_id'],
  ]),
});
