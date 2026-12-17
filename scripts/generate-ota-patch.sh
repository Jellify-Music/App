#!/usr/bin/env bash
# Usage: generate-ota-patch.sh <previous-release-dir> <release-dir> <bundle>
# Builds a differential patch from the previously published bundle so devices
# download a few KB instead of the full bundle. Skips when there is no previous bundle.
set -euo pipefail

prev="$1"
new="$2"
bundle="$3"

rm -rf "$new/patches"
# GitHub archives honour export-ignore: patches stay out of the full zip but remain reachable via raw URLs
echo 'patches/ export-ignore' > "$new/.gitattributes"

if [ ! -f "$prev/$bundle" ]; then
  echo "No previous $bundle in $prev, skipping patch generation"
  exit 0
fi

# The ported OTA module applies react-native-nitro-ota's NITROBSD patches; its CLI is plain Node
bunx --bun --package react-native-nitro-ota@0.14.1 nitro-ota patch --old "$prev" --new "$new" --bundle "$bundle"
