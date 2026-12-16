import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { SessionRecap } from '@/types/interfaces';
import { notFound, notesPatchHandler, parseJsonArray, readRoute, editRoute, deleteHandler, deleteWithLinks, replaceLinks, groupIds } from '@/lib/apiHelpers';

function replaceTagsForRecap(
    db: ReturnType<typeof getDb>,
    recapId: string | number,
    npcs: string[], locations: string[], quests: string[], items: string[],
    factions: string[] = [], deities: string[] = []
) {
    return replaceLinks(db, 'recap_id', Number(recapId), [
        ['recap_npcs', 'npc_id', npcs.map(Number)],
        ['recap_locations', 'location_id', locations],
        ['recap_quests', 'quest_id', quests.map(Number)],
        ['recap_items', 'item_id', items.map(Number)],
        ['recap_factions', 'faction_id', factions],
        ['recap_deities', 'deity_id', deities.map(Number)],
    ]);
}

const TABLE = 'session_recaps';

export async function GET(request?: NextRequest) {
    return readRoute(request, 'Error reading Session Recaps file:', 'Failed to load Session Recaps', async () => {
        const db = getDb();
        const [res, npcRows, locRows, questRows, itemRows, factionRows, deityRows] = await db.batch([
            `SELECT * FROM ${TABLE}`,
            `SELECT recap_id, npc_id FROM recap_npcs`,
            `SELECT recap_id, location_id FROM recap_locations`,
            `SELECT recap_id, quest_id FROM recap_quests`,
            `SELECT recap_id, item_id FROM recap_items`,
            `SELECT recap_id, faction_id FROM recap_factions`,
            `SELECT recap_id, deity_id FROM recap_deities`,
        ], "read");

        const npcMap = groupIds(npcRows.rows, 'recap_id', 'npc_id');
        const locMap = groupIds(locRows.rows, 'recap_id', 'location_id');
        const questMap = groupIds(questRows.rows, 'recap_id', 'quest_id');
        const itemMap = groupIds(itemRows.rows, 'recap_id', 'item_id');
        const factionMap = groupIds(factionRows.rows, 'recap_id', 'faction_id');
        const deityMap = groupIds(deityRows.rows, 'recap_id', 'deity_id');

        const data: SessionRecap[] = res.rows.map((r: Record<string, unknown>) => {
            const id = String(r.id);
            return {
                id,
                date: r.date !== undefined ? String(r.date) : '',
                title: r.title !== undefined ? String(r.title) : '',
                recap: r.recap !== undefined ? String(r.recap) : '',
                author: r.author !== undefined ? String(r.author) : undefined,
                session_number: r.session_number !== undefined && r.session_number !== null ? Number(r.session_number) : null,
                notes: parseJsonArray(r.notes),
                tagged_npcs: npcMap.get(id) ?? [],
                tagged_locations: locMap.get(id) ?? [],
                tagged_quests: questMap.get(id) ?? [],
                tagged_items: itemMap.get(id) ?? [],
                tagged_factions: factionMap.get(id) ?? [],
                tagged_deities: deityMap.get(id) ?? [],
            };
        });
        return NextResponse.json(data);
    });
}

export async function POST(request: NextRequest) {
    return editRoute(request, 'Error creating Session Recap:', 'Failed to create Session Recap', async () => {
        const db = getDb();
        const newRecap: SessionRecap = await request.json();
        if (!Array.isArray(newRecap.notes)) newRecap.notes = [];
        const res = await db.execute({ sql: `INSERT INTO ${TABLE} (date,title,recap,author,notes,session_number) VALUES (?,?,?,?,?,COALESCE(?, (SELECT COALESCE(MAX(session_number),0)+1 FROM ${TABLE})))`, args: [newRecap.date, newRecap.title, newRecap.recap, newRecap.author ?? null, JSON.stringify(newRecap.notes ?? []), typeof newRecap.session_number === 'number' ? newRecap.session_number : null] });
        const newId = Number(res.lastInsertRowid ?? 0);
        await replaceTagsForRecap(db, newId, newRecap.tagged_npcs ?? [], newRecap.tagged_locations ?? [], newRecap.tagged_quests ?? [], newRecap.tagged_items ?? [], newRecap.tagged_factions ?? [], newRecap.tagged_deities ?? []);
        return NextResponse.json({ success: true, data: { ...newRecap, id: String(newId) } });
    });
}

export async function PUT(request: NextRequest) {
    return editRoute(request, 'Error updating Session Recap:', 'Failed to update Session Recap', async () => {
        const db = getDb();
        const updatedRecap: SessionRecap = await request.json();
        const res = await db.execute({ sql: `UPDATE ${TABLE} SET date=?,title=?,recap=?,author=?,notes=?,session_number=COALESCE(?,session_number) WHERE id=?`, args: [updatedRecap.date, updatedRecap.title, updatedRecap.recap, updatedRecap.author || null, JSON.stringify(updatedRecap.notes ?? []), typeof updatedRecap.session_number === 'number' ? updatedRecap.session_number : null, Number(updatedRecap.id)] });
        if ((res.rowsAffected ?? 0) === 0) return notFound('Session Recap not found');
        await replaceTagsForRecap(db, updatedRecap.id!, updatedRecap.tagged_npcs ?? [], updatedRecap.tagged_locations ?? [], updatedRecap.tagged_quests ?? [], updatedRecap.tagged_items ?? [], updatedRecap.tagged_factions ?? [], updatedRecap.tagged_deities ?? []);
        return NextResponse.json({ success: true, data: updatedRecap });
    });
}

export const PATCH = notesPatchHandler({
    table: TABLE,
    idRequiredMessage: 'Recap ID is required',
    notFoundMessage: 'Recap not found',
    updateFailedMessage: 'Failed to update recap notes',
    logLabel: 'Error updating recap notes:',
});

export const DELETE = deleteHandler({
  idRequiredMessage: 'ID is required',
  notFoundMessage: 'Session Recap not found',
  logLabel: 'Error deleting Session Recap:',
  failureMessage: 'Failed to delete Session Recap',
  remove: (db, id) => deleteWithLinks(db, TABLE, Number(id), [
    ['recap_npcs', 'recap_id'],
    ['recap_locations', 'recap_id'],
    ['recap_quests', 'recap_id'],
    ['recap_items', 'recap_id'],
    ['recap_factions', 'recap_id'],
    ['recap_deities', 'recap_id'],
  ]),
});
