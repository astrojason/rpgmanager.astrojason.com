import { NextRequest, NextResponse } from 'next/server';
import { Item } from '@/types/interfaces';
import { getDb } from '@/lib/turso';
import { sanitizeOptionalText, sanitizeText } from '@/utils/sanitize';
import { filterForRole, notFound, notesPatchHandler, parseJsonArray, readRoute, editRoute, deleteHandler, deleteWithLinks, replaceLinks, groupIds } from '@/lib/apiHelpers';

const TABLE = 'items';

function rowToItem(
    row: Record<string, unknown>,
    npcs: string[],
    pcs: string[],
    locations: string[],
    recaps: string[],
): Item {
    return {
        id: String(row.id),
        name: sanitizeText(row.name) ?? '',
        category: sanitizeText(row.category) ?? '',
        pronunciation: sanitizeOptionalText(row.pronunciation),
        type_tag: sanitizeOptionalText(row.type_tag),
        description: sanitizeOptionalText(row.description),
        properties: sanitizeOptionalText(row.properties),
        image: sanitizeOptionalText(row.image),
        hidden: row.hidden ? true : false,
        gm_notes: sanitizeOptionalText(row.gm_notes),
        notes: parseJsonArray(row.notes),
        tagged_npcs: npcs,
        tagged_pcs: pcs,
        tagged_locations: locations,
        tagged_recaps: recaps,
    };
}

function replaceItemTags(db: ReturnType<typeof getDb>, itemId: number, npcs: string[], pcs: string[], locations: string[]) {
    return replaceLinks(db, 'item_id', itemId, [
        ['item_npcs', 'npc_id', npcs.map(Number)],
        ['item_pcs', 'pc_id', pcs.map(Number)],
        ['item_locations', 'location_id', locations],
    ]);
}

export async function GET(request?: NextRequest) {
    return readRoute(request, 'Error loading items:', 'Failed to load items', async (role) => {
        const db = getDb();
        const [res, npcRows, pcRows, locRows, recapRows] = await db.batch([
            `SELECT * FROM ${TABLE}`,
            `SELECT item_id, npc_id FROM item_npcs`,
            `SELECT item_id, pc_id FROM item_pcs`,
            `SELECT item_id, location_id FROM item_locations`,
            `SELECT item_id, recap_id FROM recap_items`,
        ], "read");

        const npcMap = groupIds(npcRows.rows, 'item_id', 'npc_id');
        const pcMap = groupIds(pcRows.rows, 'item_id', 'pc_id');
        const locMap = groupIds(locRows.rows, 'item_id', 'location_id');
        const recapMap = groupIds(recapRows.rows, 'item_id', 'recap_id');
        const items: Item[] = (res.rows as Record<string, unknown>[]).map((row) => {
            const id = String(row.id);
            return rowToItem(
                row,
                npcMap.get(id) ?? [],
                pcMap.get(id) ?? [],
                locMap.get(id) ?? [],
                recapMap.get(id) ?? [],
            );
        });
        return NextResponse.json(filterForRole(items, role));
    });
}

export async function POST(request: NextRequest) {
    return editRoute(request, 'Error creating item:', 'Failed to create item', async () => {
        const db = getDb();
        const body: Item = await request.json();
        const tx = await db.transaction('write');
        try {
            const res = await tx.execute({
                sql: `INSERT INTO ${TABLE} (name,category,pronunciation,type_tag,description,properties,image,hidden,gm_notes,notes) VALUES (?,?,?,?,?,?,?,?,?,?)`,
                args: [
                    body.name ?? null,
                    body.category ?? null,
                    body.pronunciation ?? null,
                    body.type_tag ?? null,
                    body.description ?? null,
                    body.properties ?? null,
                    body.image ?? null,
                    body.hidden ? 1 : 0,
                    body.gm_notes ?? null,
                    JSON.stringify(body.notes ?? []),
                ],
            });
            const newId = Number(res.lastInsertRowid ?? 0);
            await tx.commit();
            await replaceItemTags(db, newId, body.tagged_npcs ?? [], body.tagged_pcs ?? [], body.tagged_locations ?? []);
            return NextResponse.json({ success: true, data: { ...body, id: String(newId) } });
        } catch (e) {
            await tx.rollback();
            throw e;
        }
    });
}

export async function PUT(request: NextRequest) {
    return editRoute(request, 'Error updating item:', 'Failed to update item', async () => {
        const db = getDb();
        const body: Item = await request.json();
        const idNum = Number(body.id);
        const res = await db.execute({
            sql: `UPDATE ${TABLE} SET name=?,category=?,pronunciation=?,type_tag=?,description=?,properties=?,image=?,hidden=?,gm_notes=?,notes=? WHERE id=?`,
            args: [
                body.name ?? null,
                body.category ?? null,
                body.pronunciation ?? null,
                body.type_tag ?? null,
                body.description ?? null,
                body.properties ?? null,
                body.image ?? null,
                body.hidden ? 1 : 0,
                body.gm_notes ?? null,
                JSON.stringify(body.notes ?? []),
                idNum,
            ],
        });
        if ((res.rowsAffected ?? 0) === 0) {
            return notFound('Item not found');
        }
        await replaceItemTags(db, idNum, body.tagged_npcs ?? [], body.tagged_pcs ?? [], body.tagged_locations ?? []);
        return NextResponse.json({ success: true, data: body });
    });
}

export const PATCH = notesPatchHandler({
    table: TABLE,
    idRequiredMessage: 'Item ID is required',
    notFoundMessage: 'Item not found',
    updateFailedMessage: 'Failed to update item notes',
    logLabel: 'Error updating item notes:',
});

export const DELETE = deleteHandler({
  idRequiredMessage: 'Item ID is required',
  notFoundMessage: 'Item not found',
  logLabel: 'Error deleting item:',
  failureMessage: 'Failed to delete item',
  remove: (db, id) => deleteWithLinks(db, TABLE, Number(id), [
    ['item_npcs', 'item_id'],
    ['item_pcs', 'item_id'],
    ['item_locations', 'item_id'],
    ['recap_items', 'item_id'],
  ]),
});
