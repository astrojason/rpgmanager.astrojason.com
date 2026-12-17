# RPG Manager

| Folder | App |
|---|---|
| [`apps/web`](apps/web) | RPG Manager web app (Next.js) |
| [`apps/dnd_rag`](apps/dnd_rag) | D&D Oracle: ask questions of the campaign vault (FastAPI server and Tauri desktop app) |

Each app is self-contained: run its commands from its own folder.

## Deploying the web app

The Vercel project's **Root Directory** must be `apps/web`.

## Releasing D&D Oracle

```bash
scripts/release-dnd-rag.sh            # deploy the server to astroserver, then build the desktop app
scripts/release-dnd-rag.sh server     # only the server
scripts/release-dnd-rag.sh desktop    # only the desktop app
```

It checks first that `docker`, `ssh`, `npm` and `cargo` are installed and that `apps/dnd_rag/.env` and `apps/dnd_rag/tauri-app/.env` (with `VITE_TURSO_TOKEN`) exist. The desktop bundle is written to `apps/dnd_rag/tauri-app/src-tauri/target/release/bundle/`.
