#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/env.sh"

if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
	exit 0
fi
mkdir -p "$DATA_DIR" "$CONFIG_DIR" "$CACHE_DIR" "$LOG_DIR"
cp "$SCRIPT_DIR/network.xml" "$CONFIG_DIR/network.xml"
sed -i '' "s/__PORT__/$FIXTURE_PORT/g" "$CONFIG_DIR/network.xml"

HTTP_PROXY=http://127.0.0.1:9 HTTPS_PROXY=http://127.0.0.1:9 NO_PROXY=127.0.0.1,localhost \
nohup "$JELLYFIN_BIN" \
	--datadir "$DATA_DIR" \
	--configdir "$CONFIG_DIR" \
	--cachedir "$CACHE_DIR" \
	--logdir "$LOG_DIR" \
	--ffmpeg "$FFMPEG_BIN" \
	--webdir "$WEB_DIR" \
	>"$LOG_DIR/stdout.log" 2>&1 &
echo $! >"$PID_FILE"

for _ in $(seq 1 300); do
	if curl -fs "$FIXTURE_URL/System/Info/Public" | grep -q ProductName; then
		exit 0
	fi
	sleep 1
done
echo "Jellyfin did not come up, see $LOG_DIR" >&2
exit 1
