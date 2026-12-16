# CLAUDE.md (web)

Repo-wide rules are in the root `CLAUDE.md`. Run everything below from `apps/web`.

## Done means

`npm run test` and `npm run build` both pass.

## Database

- **No migration files or migration tooling.** For a new table, column or index, give the SQL in a copyable code block and wait for confirmation that it has been run before shipping code that depends on it.
- **Never add DDL to application code.** No `CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, or any other schema-modification statement belongs in route handlers, lib files, or anywhere else in `src/`. The DB schema is already applied; trust it.

## Errors in the UI

Errors are toasts, never cards or inline blocks: persistent, bottom right, full message with a copy button. Raise them through `ErrorBlock`, the shared error toast.

## Version

In `package.json`, shown in the UI footer as a link to `/changelog` (short hash and commit message, last 50, from `/api/changelog`).
