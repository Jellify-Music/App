#!/usr/bin/env bash
# Installs the pinned Jellyfin server at $JELLYFIN_APP from the official DMG, without Homebrew.
# `brew install --cask jellyfin` refuses to install when /Applications/Jellyfin.app already exists,
# and on a Mac with the Jellyfin iOS client installed from the App Store that path is the client.
set -euo pipefail
source "$(dirname "$0")/env.sh"

VERSION=12.4
URL="https://repo.jellyfin.org/files/server/macos/stable/v$VERSION/arm64/jellyfin_$VERSION-arm64.dmg"
SHA256=504c0e201e4d9374403300622317b9a6b8b86f860a2a52eea5734f9abf70769d

if [ -x "$JELLYFIN_BIN" ]; then
	exit 0
fi
[ "$(uname -m)" = arm64 ] || { echo "Only the arm64 Jellyfin build is pinned" >&2; exit 1; }

work="$(mktemp -d)"
mount="$work/mount"
trap 'hdiutil detach -quiet "$mount" 2>/dev/null || true; rm -rf "$work"' EXIT

curl -fsSL --retry 3 -o "$work/jellyfin.dmg" "$URL"
echo "$SHA256  $work/jellyfin.dmg" | shasum -a 256 -c -
mkdir -p "$mount"
hdiutil attach -quiet -nobrowse -readonly -mountpoint "$mount" "$work/jellyfin.dmg"
mkdir -p "$(dirname "$JELLYFIN_APP")"
rm -rf "$JELLYFIN_APP"
ditto "$mount/Jellyfin.app" "$JELLYFIN_APP"
xattr -dr com.apple.quarantine "$JELLYFIN_APP" 2>/dev/null || true
[ -x "$JELLYFIN_BIN" ] || { echo "$JELLYFIN_BIN is missing after install" >&2; exit 1; }
