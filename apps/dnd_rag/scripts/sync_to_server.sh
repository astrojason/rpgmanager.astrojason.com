#!/bin/bash
set -e
cd /Users/jasonsylvester/Projects/tools/dnd_rag
set -a && source .env && set +a

NOTIFIER_APP="/Applications/dnd-oracle-notifier.app/Contents/MacOS/terminal-notifier"

notify() {
    if [ -x "$NOTIFIER_APP" ]; then
        "$NOTIFIER_APP" -title "D&D Oracle" -subtitle "Nightly Ingest" -message "$1" -group dnd-ingest
    else
        osascript -e "display notification \"$1\" with title \"D&D Oracle\" subtitle \"Nightly Ingest\""
    fi
}
trap 'notify "Ingest failed — check /tmp/com.dnd.ingest.err"' ERR

/Users/jasonsylvester/.local/bin/uv run ingest.py
rsync -az --delete data/chroma_db/ astrojason@astroserver.lan:~/dnd-rag-data/chroma_db/
curl -s -X POST http://astroserver.lan:8765/reload

notify "Ingest and sync complete"
