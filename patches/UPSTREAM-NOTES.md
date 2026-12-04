# Upstream notes

## uniwind (vendored build)

- Package: `uniwind` 1.14.0, built from https://github.com/uni-stack/uniwind at commit `153de6c38705629553f379a21cc228c7ce6a3c7c` (branch `nitro-ui`), packed with `bun pm pack` from `packages/uniwind` after `bun run build`.
- Why: NitroUI support (`uniwind/nitro-ui` bundler plugin, `className` on NitroUI components) is alpha and not published to npm.
- File: `vendor/uniwind-1.14.0-nitro-ui-153de6c.tgz`, depended on as `"uniwind": "file:vendor/uniwind-1.14.0-nitro-ui-153de6c.tgz"`.
- Replace with the npm release: once a `uniwind` version ships the NitroUI plugin, set `"uniwind"` in `package.json` to that version, delete the tarball, and run `bun install`.

## nitro-ui-bundler, nitro-ui-cli, nitro-ui-harness (patches)

- Files: `nitro-ui-bundler@0.3.0.patch`, `nitro-ui-cli@0.3.0.patch`, `nitro-ui-harness@0.3.0.patch`, copied unchanged from the uniwind repository at the commit above (`patches/`), applied through `patchedDependencies` in `package.json`.
- Bug: NitroUI 0.3.0 has no app bundler plugins; the patches backport margelo/nitro-ui#927 (app.json `bundler.plugins` and the `nitro-ui` export condition), which Uniwind's NitroUI plugin needs.
- Remove: drop the patches and `patchedDependencies` once a NitroUI release includes #927.

## iOS status bar style (nitro-ui-renderer)

- Gap: NitroUI's root view controller (`CustomViewController`) exposes no status bar style API, and `UIApplication.setStatusBarStyle` is ignored in scene-based apps, so `Modules/StatusBar` replaces `preferredStatusBarStyle` on the root and presented view controller classes at runtime.
- Remove: once NitroUI offers a status bar style API (issue: upstream:nitro-ui, see Re-Jellify PR #190), call it from `Modules/StatusBar` and delete the runtime method replacement.

# Upstream patches

## nitro-ui-renderer@0.3.0

Patch file: `nitro-ui-renderer@0.3.0.patch`

Gap: views have no `testID`, `accessibilityLabel` or `accessible` props, so Maestro selectors (`id:`, `text:`) cannot match anything.

Fix: `View` in the nitro spec gets `testID`, `accessibilityLabel` and `accessible`, with nitrogen regenerated, and the shared view prop setters forward them to every host component.

- iOS: `accessibilityIdentifier`, `accessibilityLabel`, `isAccessibilityElement`.
- Android: `testID` becomes the accessibility node's `viewIdResourceName` through an `AccessibilityDelegateCompat` (what Maestro and UiAutomator read as `resource-id`), `accessibilityLabel` becomes `contentDescription`, `accessible` becomes focusable.

Not covered yet: `accessibilityRole` and `accessibilityState`.

Tracking issue: #196 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.3.0 (touch location)

Patch file: `nitro-ui-renderer@0.3.0.patch` (same file as above)

Gap: gesture recognizers expose no touch position. `PanGestureRecognizer` only has `translation` and `velocity`, so a slider cannot seek to where the track is tapped.

Fix: `LongPressGestureRecognizer.location(inView)` returns the first touch in the given view's coordinates, in points, with nitrogen regenerated.

- iOS: `UILongPressGestureRecognizer.location(in:)`.
- Android: the last event's raw position mapped through `getLocationOnScreen` and the display density.

Used by `src/components/Global/components/slider.tsx` through a zero-duration long press with unbounded `allowableMovement`, which gives touch-down, move and touch-up with a position in one recognizer.

Tracking issue: #216 (`upstream:nitro-ui`).
