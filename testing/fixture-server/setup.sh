#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/env.sh"

command -v bun >/dev/null || { echo "bun is required" >&2; exit 1; }
"$SCRIPT_DIR/install-jellyfin.sh"
# The generators fall back to the ffmpeg that ships inside Jellyfin.app.
command -v ffmpeg >/dev/null || export PATH="$(dirname "$FFMPEG_BIN"):$PATH"

"$SCRIPT_DIR/stop.sh"
rm -rf "$DATA_DIR" "$CONFIG_DIR" "$CACHE_DIR" "$LOG_DIR" "$SNAPSHOT_DIR"
mkdir -p "$FIXTURE_ROOT"

[ -f "$FIXTURE_ROOT/library-manifest.json" ] || bun "$SCRIPT_DIR/generate-library.ts" "$MUSIC_DIR"

"$SCRIPT_DIR/start.sh"
FIXTURE_URL="$FIXTURE_URL" bun "$SCRIPT_DIR/configure.ts" "$MUSIC_DIR"
FIXTURE_URL="$FIXTURE_URL" bun "$SCRIPT_DIR/suite-data.ts" "$MUSIC_DIR"

"$SCRIPT_DIR/stop.sh"
mkdir -p "$SNAPSHOT_DIR"
rsync -a --delete "$DATA_DIR/" "$SNAPSHOT_DIR/data/"
rsync -a --delete "$CONFIG_DIR/" "$SNAPSHOT_DIR/config/"
"$SCRIPT_DIR/start.sh"
