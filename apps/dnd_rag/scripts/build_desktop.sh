#!/bin/bash
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/../tauri-app"
npm run tauri build
