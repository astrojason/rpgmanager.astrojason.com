#!/usr/bin/env bash
# Releases D&D Oracle (apps/dnd_rag): deploys the server to astroserver, then builds the desktop app.
#
#   scripts/release-dnd-rag.sh            both steps
#   scripts/release-dnd-rag.sh server     only the server
#   scripts/release-dnd-rag.sh desktop    only the desktop app
#
# It checks everything both steps need first, so it stops before deploying if the desktop build
# could not follow.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/apps/dnd_rag"
step="${1:-all}"

case "$step" in
  all|server|desktop) ;;
  *) echo "Usage: $0 [server|desktop]" >&2; exit 2 ;;
esac

problems=()
need() { command -v "$1" >/dev/null 2>&1 || problems+=("$1 is not installed ($2)"); }

if [ "$step" != desktop ]; then
  need docker "needed to build the server image"
  need ssh "needed to reach astroserver"
  need scp "needed to reach astroserver"
  [ -f "$APP/.env" ] || problems+=("apps/dnd_rag/.env is missing (copied to the server)")
fi
if [ "$step" != server ]; then
  need npm "needed to build the desktop app"
  need cargo "needed to build the desktop app (https://rustup.rs)"
  grep -q '^VITE_TURSO_TOKEN=.\+' "$APP/tauri-app/.env" 2>/dev/null \
    || problems+=("apps/dnd_rag/tauri-app/.env needs VITE_TURSO_TOKEN (see .env.example)")
fi

if [ ${#problems[@]} -gt 0 ]; then
  printf 'Cannot release yet:\n' >&2
  printf '  - %s\n' "${problems[@]}" >&2
  exit 1
fi

if [ "$step" != desktop ]; then
  echo "==> Deploying the server to astroserver"
  "$APP/scripts/deploy_to_server.sh"
fi

if [ "$step" != server ]; then
  echo "==> Building the desktop app"
  [ -d "$APP/tauri-app/node_modules" ] || (cd "$APP/tauri-app" && npm ci)
  "$APP/scripts/build_desktop.sh"
  echo "==> Built: $APP/tauri-app/src-tauri/target/release/bundle/"
fi

echo "==> Done"
