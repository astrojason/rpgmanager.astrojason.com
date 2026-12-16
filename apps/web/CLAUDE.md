# CLAUDE.md (web)

Repo-wide rules are in the root `CLAUDE.md`. Run everything below from `apps/web`.

## Done means

`npm run test` and `npm run build` both pass.

## Database

- **sql/** — create a numbered `.sql` file (e.g. `002_add_tags.sql`) for every new table, column, or index. These are run manually against the DB — never in application code.
- **Never add DDL to application code.** No `CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, or any other schema-modification statement belongs in route handlers, lib files, or anywhere else in `src/`. The DB schema is already applied; trust it.

## Errors in the UI

Every error is surfaced as a copyable block containing the full error message.

## Version

In `package.json`, shown in the UI footer as a link to `/changelog` (short hash and commit message, last 50, from `/api/changelog`).
