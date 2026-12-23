set -euo pipefail

# The native framework's ID depends on the folder the bundler runs in. Xcode runs it in ios/, and an update
# bundled anywhere else has another ID, so installed apps refuse to start it.
cd "$(dirname "$0")/../ios"
nitro-ui bundle --root .. --xcode
