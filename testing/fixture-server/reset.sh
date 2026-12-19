#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/env.sh"

[ -d "$SNAPSHOT_DIR/data" ] || { echo "No snapshot, run setup.sh first" >&2; exit 1; }
"$SCRIPT_DIR/stop.sh"
rsync -a --delete "$SNAPSHOT_DIR/data/" "$DATA_DIR/"
rsync -a --delete "$SNAPSHOT_DIR/config/" "$CONFIG_DIR/"
rm -rf "$CACHE_DIR"
"$SCRIPT_DIR/start.sh"
