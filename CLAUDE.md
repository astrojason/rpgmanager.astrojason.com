# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

A monorepo of independent apps. Each has its own dependencies, version, tests, `TODO.md` and `CLAUDE.md`; run its commands from its own folder.

| Folder | App |
|---|---|
| `apps/web` | RPG Manager web app (Next.js, deployed to Vercel), with its Firebase functions in `apps/web/functions` |
| `apps/dnd_rag` | D&D Oracle: Python/FastAPI RAG server over the Obsidian vault, plus its Tauri desktop app |

## Development workflow

TDD: write failing tests first (to confirm the bug or cover the new feature), then implement until all tests pass. Repeat until done.

A task is not done until:
1. All tests of every app you touched pass
2. That app builds (or, for `dnd_rag`, the server starts cleanly)
3. Progress is recorded in the app's **TODO.md** — every bug, feature, and enhancement must have an entry there. Before starting work, check if it's already listed. If it isn't, add it. Remove the item once the work has been committed — the git log is the record; create the file if it doesn't exist.

## Error handling

Nothing is allowed to fail silently. Every error must be surfaced to the user with the full error message. Never swallow errors with empty catch blocks or display vague fallback text.

## Versioning

Each app is versioned on its own. Any commit touching an app's files (other than `CLAUDE.md`) must include a version bump for that app — patch for fixes, minor for new features, major for breaking changes. CLAUDE.md-only commits may use `--no-verify` to skip the bump. The version is shown in the app's UI as a clickable link to its changelog, which renders the git log for that app.
