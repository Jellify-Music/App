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

## nitro-ui-navigation@0.3.0

Patch file: `nitro-ui-navigation@0.3.0.patch`

Gaps: the bottom tab navigator only draws the native tab bar (no `tabBar` render prop, no `tabPress` event, no per-tab test IDs or tint colours, no room for the miniplayer above the bar), and sheets have no `'fitToContents'` detent, which every upstream sheet uses.

Fix (specs changed, nitrogen regenerated):

- `NavigationTabs.tabBarHidden`: iOS hides the `UITabBarController` bar (`isTabBarHidden` on iOS 18+, `tabBar.isHidden` before), Android hides the `BottomNavigationView`.
- `createBottomTabNavigator` takes `tabBar?: (props: TabBarProps) => ReactNode`; when set, the native bar is hidden and the element is rendered below the tabs. `EventMap` has a preventable `tabPress`. `tabBarIcon` also takes a render function and `tabBarButtonTestID` is added, both for a custom bar.
- `createStackNavigator` pops to its first screen on a `tabPress` of its focused tab (as `@react-navigation/native-stack` does).
- `sheetAllowedDetents: 'fitToContents'`: the navigator wraps the screen in an absolutely positioned top view with its natural height and sets `NavigationScreen.sheetFitToContents`. iOS lays the screen out below its header (`edgesForExtendedLayout = []`), uses one custom detent at the header plus that view's height and invalidates it when the view's layer bounds change; Android sizes the sheet's content container to that view's height, wraps the sheet and follows the view's layout changes.

Tracking issue: #215 (`upstream:nitro-ui`). Header styling gaps: #213.

## nitro-ui-bundler@0.3.0, nitro-ui-harness@0.3.0 (browser resolve conditions)

- Bug: the bundler builds with Rolldown's `neutral` platform and only the `nitro-ui` condition, so package `exports` resolve to the `default`/Node entry. `axios` then pulls `lib/platform/node` and `lib/adapters/http.js` and the bundle fails with `Could not resolve 'http'` / `'crypto'`, for release, dev server and test bundles on both platforms.
- Fix: `conditionNames: ['nitro-ui', 'browser', 'import', 'default']` and `aliasFields: [['browser']]` in the resolve options of `src/buildOptions.ts` (release bundles), `src/dev.ts` (dev server) and the harness `bundleTests`. The `browser` condition and the package.json `browser` field select axios's browser build and remap its Node-only files. The `react-native` condition is not used: NitroUI is not React Native, and packages' React Native builds import `react-native` (`react-native-uuid` failed with `Could not resolve 'react-native'`).
- Patch files: `nitro-ui-bundler@0.3.0.patch` (same file as the app bundler plugins entry above, extended) and `nitro-ui-harness@0.3.0.patch`.
