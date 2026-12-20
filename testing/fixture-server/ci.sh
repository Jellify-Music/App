#!/usr/bin/env bash
# Brings the fixture server up for a CI job. The self-hosted Macs keep FIXTURE_ROOT between jobs, so
# the library and snapshot are built once per host and rebuilt only when the scripts that produce
# them change; every other job restores the snapshot, discarding what earlier runs changed.
set -euo pipefail
source "$(dirname "$0")/env.sh"

stamp="$FIXTURE_ROOT/scripts.sha256"
current="$(cd "$SCRIPT_DIR" && cat env.sh install-jellyfin.sh setup.sh generate-library.ts configure.ts suite-data.ts network.xml | shasum -a 256 | cut -d' ' -f1)"

if [ -d "$SNAPSHOT_DIR/data" ] && [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$current" ] && [ -x "$JELLYFIN_BIN" ]; then
	echo "Restoring the fixture snapshot in $FIXTURE_ROOT"
	"$SCRIPT_DIR/reset.sh"
else
	echo "Building the fixture server in $FIXTURE_ROOT"
	"$SCRIPT_DIR/stop.sh"
	# The library depends on the generator, so a changed generator regenerates it.
	rm -rf "$FIXTURE_ROOT/music" "$FIXTURE_ROOT/library-manifest.json" "$stamp"
	"$SCRIPT_DIR/setup.sh"
	echo "$current" >"$stamp"
fi
curl -fsS "$FIXTURE_URL/System/Info/Public"
echo
