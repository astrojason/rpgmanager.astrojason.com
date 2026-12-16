import { AsyncLocalStorage } from 'node:async_hooks';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/turso';
import { ServerUserRole, verifyRequestAuth } from '@/lib/apiAuth';

export function isPrivilegedRole(role: ServerUserRole): boolean {
  return role === 'admin' || role === 'dm';
}

/** The stored values the current read could not use, sent back with its reply. */
const unreadable = new AsyncLocalStorage<string[]>();

function reportUnreadable(value: unknown) {
  const excerpt = String(value).slice(0, 80);
  console.warn(`Unreadable stored value shown as empty: ${excerpt}`);
  unreadable.getStore()?.push(excerpt);
}

/**
 * Parse a JSON-ish DB column value. A single malformed row must not 500 the whole list
 * endpoint, so it falls back and reports the value to the reader (see readRoute).
 */
export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(String(value)) as T;
  } catch {
    reportUnreadable(value);
    return fallback;
  }
}

/**
 * Parse a JSON array column (notes, reminders, ...). Anything that is not a JSON array —
 * null, malformed text, or a legacy object — yields an empty array, so list endpoints never
 * 500 on, or try to "repair", a single odd row. Anything stored but unusable is reported.
 */
export function parseJsonArray<T = unknown>(value: unknown): T[] {
  const parsed = safeJsonParse<unknown>(value, null);
  if (Array.isArray(parsed)) return parsed as T[];
  if (parsed !== null) reportUnreadable(value);
  return [];
}

/** Names the values only to GMs: they can hold things players must not see. */
function addDataWarnings(response: NextResponse, excerpts: string[], role: ServerUserRole) {
  if (excerpts.length === 0) return response;
  const warnings = isPrivilegedRole(role)
    ? excerpts.slice(0, 10).map((e) => `A stored value could not be read and is shown as empty: “${e}”`)
    : [`${excerpts.length} stored values could not be read and are shown as empty. Tell your GM.`];
  response.headers.set('x-data-warnings', encodeURIComponent(JSON.stringify(warnings)));
  return response;
}

/**
 * Server-side enforcement of the "hidden from players" / "GM notes" concepts: drops rows
 * marked hidden and strips gm_notes for anyone who isn't admin/dm. Must run on every GET
 * route that returns hidden/gm_notes fields — the client-side badges/filters are a UX
 * layer on top, not the access-control boundary.
 */
export function filterForRole<T extends { hidden?: boolean; gm_notes?: string | null }>(
  rows: T[],
  role: ServerUserRole
): T[] {
  if (isPrivilegedRole(role)) return rows;
  return rows
    .filter(row => !row.hidden)
    .map(row => {
      if (row.gm_notes === undefined) return row;
      const copy = { ...row };
      delete copy.gm_notes;
      return copy;
    });
}

function requireId(
  searchParams: URLSearchParams,
  idRequiredMessage: string
): { id: string } | { error: NextResponse } {
  const id = searchParams.get('id');
  if (!id) {
    return { error: NextResponse.json({ error: idRequiredMessage }, { status: 400 }) };
  }
  return { id };
}

export function notFound(notFoundMessage: string): NextResponse {
  return NextResponse.json({ error: notFoundMessage }, { status: 404 });
}

export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  logLabel: string,
  failureMessage: string
): Promise<T | NextResponse> {
  try {
    return await operation();
  } catch (error) {
    // request.json() on a malformed body is the caller's mistake, not a server fault.
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: `Invalid JSON in request body: ${error.message}` }, { status: 400 });
    }
    console.error(logLabel, error);
    return NextResponse.json({ error: failureMessage }, { status: 500 });
  }
}

type Db = ReturnType<typeof getDb>;
type Transaction = Awaited<ReturnType<Db['transaction']>>;
type SqlValue = string | number | null;

const EDITOR_ROLES: Array<'admin' | 'dm'> = ['admin', 'dm'];

/** GET shape: any signed-in user; the handler gets the role so it can filter what it returns. */
export async function readRoute(
  request: NextRequest | undefined,
  logLabel: string,
  failureMessage: string,
  handler: (role: ServerUserRole) => Promise<NextResponse>
): Promise<NextResponse> {
  const authResult = await verifyRequestAuth(request);
  if ('errorResponse' in authResult) return authResult.errorResponse;
  const role = authResult.user?.role ?? null;
  const excerpts: string[] = [];
  const response = await unreadable.run(excerpts, () => withErrorHandling(() => handler(role), logLabel, failureMessage));
  return addDataWarnings(response, excerpts, role);
}

/** POST/PUT/DELETE shape: admin and DM only. */
export async function editRoute(
  request: NextRequest,
  logLabel: string,
  failureMessage: string,
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  const authResult = await verifyRequestAuth(request, { allowedRoles: EDITOR_ROLES });
  if ('errorResponse' in authResult) return authResult.errorResponse;
  return withErrorHandling(handler, logLabel, failureMessage);
}

interface DeleteConfig {
  idRequiredMessage: string;
  notFoundMessage: string;
  logLabel: string;
  failureMessage: string;
  /** Removes the row and anything linked to it; resolves false when the row did not exist. */
  remove: (db: Db, id: string) => Promise<boolean>;
}

export function deleteHandler(config: DeleteConfig) {
  return async function DELETE(request: NextRequest) {
    return editRoute(request, config.logLabel, config.failureMessage, async () => {
      const idResult = requireId(new URL(request.url).searchParams, config.idRequiredMessage);
      if ('error' in idResult) return idResult.error;
      if (!(await config.remove(getDb(), idResult.id))) return notFound(config.notFoundMessage);
      return NextResponse.json({ success: true });
    });
  };
}

/** Deletes one row by id; false when no row matched. */
export async function deleteRow(db: Db, table: string, id: SqlValue): Promise<boolean> {
  const res = await db.execute({ sql: `DELETE FROM ${table} WHERE id=?`, args: [id] });
  return (res.rowsAffected ?? 0) > 0;
}

/** Deletes a row and its link rows in one write batch; false when the row did not exist. */
export async function deleteWithLinks(
  db: Db,
  table: string,
  id: number,
  links: Array<[table: string, column: string]>
): Promise<boolean> {
  const results = await db.batch([
    ...links.map(([linkTable, column]) => ({ sql: `DELETE FROM ${linkTable} WHERE ${column}=?`, args: [id] })),
    { sql: `DELETE FROM ${table} WHERE id=?`, args: [id] },
  ], 'write');
  return (results[links.length].rowsAffected ?? 0) > 0;
}

/** Rewrites every link set belonging to one owner row: all deletes first, then the inserts. */
export async function replaceLinks(
  db: Db,
  ownerColumn: string,
  ownerId: number,
  links: Array<[table: string, column: string, values: SqlValue[]]>
): Promise<void> {
  await db.batch([
    ...links.map(([table]) => ({ sql: `DELETE FROM ${table} WHERE ${ownerColumn}=?`, args: [ownerId] as SqlValue[] })),
    ...links.flatMap(([table, column, values]) => values.map((value) => ({
      sql: `INSERT OR IGNORE INTO ${table} (${ownerColumn}, ${column}) VALUES (?,?)`,
      args: [ownerId, value] as SqlValue[],
    }))),
  ], 'write');
}

/** Groups a link table's rows into owner id -> linked ids. */
export function groupIds(rows: unknown[], keyColumn: string, valueColumn: string): Map<string, string[]> {
  const grouped = new Map<string, string[]>();
  for (const row of rows as Record<string, unknown>[]) {
    const key = String(row[keyColumn]);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(String(row[valueColumn]));
  }
  return grouped;
}

/** Runs `work` in a write transaction: commits when it resolves true, rolls back otherwise. */
export async function inTransaction(db: Db, work: (tx: Transaction) => Promise<boolean>): Promise<boolean> {
  const tx = await db.transaction('write');
  try {
    const keep = await work(tx);
    if (keep) await tx.commit();
    else await tx.rollback();
    return keep;
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

/** The first row of a single-row settings table, shaped for the client; {} before it exists. */
export async function readSingleton(
  db: Db,
  table: string,
  shape: (row: Record<string, unknown>) => unknown
): Promise<NextResponse> {
  const res = await db.execute(`SELECT * FROM ${table} LIMIT 1`);
  if (res.rows.length === 0) return NextResponse.json({});
  return NextResponse.json(shape(res.rows[0] as Record<string, unknown>));
}

export async function upsertSingleton(db: Db, table: string, values: Record<string, SqlValue>): Promise<void> {
  const columns = Object.keys(values);
  await db.execute({
    sql: `INSERT INTO ${table} (id,${columns.join(',')}) VALUES (1,${columns.map(() => '?').join(',')}) ON CONFLICT(id) DO UPDATE SET ${columns.map((c) => `${c}=excluded.${c}`).join(',')}`,
    args: Object.values(values),
  });
}

interface NotesPatchConfig {
  table: string;
  idRequiredMessage: string;
  notFoundMessage: string;
  updateFailedMessage: string;
  logLabel: string;
  /** Most tables use an autoincrement integer id; a few (e.g. factions) use a string UUID id. */
  idType?: 'number' | 'string';
}

/**
 * Factory for the "notes-only" PATCH handler shape repeated verbatim across most
 * /api/data/<entity> routes: validate id, overwrite the notes column, 404 if no row matched.
 */
export function notesPatchHandler(config: NotesPatchConfig) {
  return async function PATCH(request: NextRequest) {
    const authResult = await verifyRequestAuth(request);
    if ('errorResponse' in authResult) return authResult.errorResponse;

    return withErrorHandling(async () => {
      const db = getDb();
      const body: { id?: string; notes?: unknown[] } = await request.json();
      if (!body.id) return NextResponse.json({ error: config.idRequiredMessage }, { status: 400 });

      const idArg = config.idType === 'string' ? body.id : Number(body.id);
      const res = await db.execute({
        sql: `UPDATE ${config.table} SET notes=? WHERE id=?`,
        args: [JSON.stringify(body.notes ?? []), idArg],
      });
      if ((res.rowsAffected ?? 0) === 0) return notFound(config.notFoundMessage);
      return NextResponse.json({ success: true });
    }, config.logLabel, config.updateFailedMessage);
  };
}
