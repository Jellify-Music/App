# Upstream notes

## nitro-ui-bundler, nitro-ui-cli, nitro-ui-harness: app bundler plugins (shipped)

NitroUI 0.4.0 includes margelo/nitro-ui#927 (app.json `bundler.plugins` and the `nitro-ui` export condition), which the `unistyles/bundler` plugin needs. The backport that came from the uniwind repository is gone: `nitro-ui-cli` is no longer patched, and the bundler and harness patches keep only the entries below (browser resolve conditions, `import.meta.env` in the dev server, gzip, dev font modules).

## iOS status bar style (nitro-ui-renderer)

- Gap: NitroUI's root view controller (`CustomViewController`) exposes no status bar style API, and `UIApplication.setStatusBarStyle` is ignored in scene-based apps, so `Modules/StatusBar` replaces `preferredStatusBarStyle` on the root and presented view controller classes at runtime.
- Remove: once NitroUI offers a status bar style API (issue: upstream:nitro-ui, see Re-Jellify PR #190), call it from `Modules/StatusBar` and delete the runtime method replacement.

# Upstream patches

## NitroUI 0.7.0 upgrade

0.7.0 runs the same nitrogen and `nitro-core` (`1.0.0-alpha.nightly.137`). Every patch was rebased with a three-way merge (0.6.1, 0.6.1 patched, 0.7.0), conflicts resolved by hand, and the navigation and renderer specs regenerated with nitrogen.

`nitro-ui-cli`, `nitro-ui-dev`, `nitro-ui-glass` and `nitro-ui-layout-starlight` still need their patches, which apply to 0.7.0 unchanged. Dropped hunks: the bundler's dev font module (#633), since 0.7.0 downloads dev fonts from the dev server (margelo/nitro-ui#1516; `icon-font.test.ts` checks it); the runtime's bundle overrides, replaced by `OTABundleProvider` (above).

Rebased by hand:

- `nitro-ui-bundler`, `nitro-ui-harness`: 0.7.0 builds resolve options in `resolveOptions.ts`, so the browser conditions go there once and reach release, dev server and test bundles. `import.meta.env` and gzip sit next to 0.7.0's `.env` defines and the new `/app.js` handler (`ETag`).
- `nitro-ui-runtime`: `HeadlessRuntime`, the splash and first-frame work (#663, #786) and the display cutout (#561) go on top of 0.7.0's OTA boot with fallback and deep-link intents.
- `nitro-ui-navigation`: 0.7.0 adds tab bar colors (#1238) and `tabPress` (#1312) with the same prop names as the patch. The patch's tabs are kept (press-only selection, label font, minimize behavior, animations, search tab, bottom accessory); upstream's Android color code, which restores the bar's colors when one is cleared, replaces the patch's, with the patch's default indicator (the active tint at 20 % opacity). `tabBarActiveIndicatorColor` comes from upstream; upstream's `tabBarBackgroundColor` option is left out, `tabBarStyle.backgroundColor` sets it. `tabPress` can be prevented, as before.
- `nitro-ui-renderer`: 0.7.0 relates gestures from JavaScript (`shouldRecognizeSimultaneouslyWith` and the failure requirements, #1500) and adds the Android `TouchArbiter` (#1497). On iOS `GestureRecognizerDelegate` answers the patch's built-in rules (an enclosing pan alongside a scroll view that allows it, presses that yield to scrolling) first, then JavaScript's relations. On Android see the long press entry below. `UIErrorHandler` and `GlobalErrorHandler` calls become `UncaughtErrorReporter` (#1531), so OTA error observers see them. `ScrollView.scrollEnabled` sits next to 0.7.0's scroll pan stand-in. 0.7.0 loads asset fonts asynchronously in Debug, which the tabular numbers hunk follows. `AssetFonts.load` takes the label to update as optional, because the patch's `TextInput.font` has no label: a text input shows the system font until a Debug font download finishes (Release builds embed fonts).

## NitroUI 0.6.1 upgrade

All patches carried over from 0.6.0. 0.6.1 runs the same nitrogen and `nitro-core` (`1.0.0-alpha.nightly.137`), so the patched generated files stay valid, and `nitro-ui upgrade` reports no native migrations. `nitro-ui-clipboard` moves to 0.1.2.

- `nitro-ui-navigation`: the three `HybridNavigationStack.swift` hunks (`onWillShow`, `present`, `didShow`) are rebased onto 0.6.1, which adds lines above each. Bun applied the 0.6.0 hunks without an error but at their old line numbers, so they landed in the wrong places and the iOS build failed (`cannot find 'screen' in scope`). When upgrading, check every patched file that also changed upstream, not only whether `bun install` succeeds.

0.6.1 changes iOS only, and none of it touches patched files:

- `nitro-ui-renderer`: deleting an `Image` disposes its native view, and image views on hidden screens release their bitmaps (`HybridImageView`, `CustomImageView`, `HybridImageLoader`, `NitroRendererHostConfig`).
- `nitro-ui-navigation`: a stack presents its modals once its view is in a window (`NavigationStackHostView`).

## NitroUI 0.6.0 upgrade

All patches carried over from 0.5.0 except the Android splash screen fix (#274): 0.6.0's `HybridWindow.shouldKeepSplashScreen` reads `isLayoutRequested` on the root only, so a descendant that keeps the flag no longer holds the splash, and `ViewState.hasFrame` is gone. `nitro-ui upgrade` reports no native migrations. Patches rebased by hand:

- `nitro-ui-bundler`, `nitro-ui-harness`: 0.6.0 adds a `jsx` transform next to `define`; the browser resolve conditions and `import.meta.env` go in beside it.
- `nitro-ui-harness`: 0.6.0 builds test bundles with development JSX (`reactCompiler({ development: true })` and `jsx.development: true`), which emits `jsxDEV` from `react/jsx-dev-runtime`. The harness helpers (`src/__tests__/support/press.tsx`, `swipe.tsx`, `touch-targets.tsx`, `view-refs.tsx` and seven harness files) record elements by wrapping `jsx` and `jsxs` from `react/jsx-runtime`, so they saw nothing and most UI harness tests failed. The patch builds test bundles with production JSX, as 0.5.0 did. Remove once the helpers also wrap `jsxDEV`.
- `nitro-ui-navigation`: import order in `HybridNavigationTabs.kt`.
- `nitro-ui-renderer`: 0.6.0 drops `RootLayoutContext` from `List` and `TextInput`, renames the private `invalidateLayout()` to `contentSizeChanged()` in `HybridTextInput.kt` and `HybridTextInput.swift` (on iOS `invalidateLayout()` is now a public view method that does not notify layout listeners, so the patched `applyFont()` calls `contentSizeChanged()`), sizes the hint font in `HybridTextInput.kt` and adds `wasLaidOut` to `ViewState.kt`. The hunks are the same changes applied on top.

Other 0.6.0 changes that touch patched areas: #1179 stops forcing black Android `TextInput` text (the patched hint colour stays, 0.6.0 keeps `Color.GRAY`); #1363 skips a gesture dispatcher for an empty recognizer list, separate from the #568 click-listener change; #1153 keeps the Android tab bar under the keyboard, as upstream's edge-to-edge `BottomTabBar` does.

`nitro-ui-renderer` 0.6.0 removes `createListDataSource`; `RecycledList` constructs `ListDataSource` directly.

## NitroUI 0.5.0 upgrade

All patches carried over from 0.4.0. 0.5.0 runs the same nitrogen, so the patched generated files are unchanged. Patches rebased by hand:

- `nitro-ui-bundler`: 0.5.0 moves the release `define` into `define(mode)` and gives the dev server `devServerDefine`, which maps `import.meta` to `{}`. The patch adds `import.meta.env` to both, ahead of `import.meta` in the dev server so the narrower key is replaced first.
- `nitro-ui-renderer`: 0.5.0 replaces `NLMarkDirty(layoutNode.ref)` with `layoutNode.markDirty()`, packs Android sizes with `LayoutNode.measuredSize` and adds a `transformLayer` to `View.swift`. The label, pixel grid, accessibility and Android text width hunks are the same changes applied on top.

`nitro-ui-core` 0.5.0 removes `Linking`. `Modules/Linking` (`app-linking`) keeps 0.4.0's `HybridLinking` for `Linking.openURL`.

## nitro-ui-renderer@0.7.0

Patch file: `nitro-ui-renderer@0.7.0.patch`

Gap: views have no `testID`, `accessibilityLabel` or `accessible` props, so Maestro selectors (`id:`, `text:`) cannot match anything.

Fix: `View` in the nitro spec gets `testID`, `accessibilityLabel` and `accessible`, with nitrogen regenerated, and the shared view prop setters forward them to every host component.

- iOS: `accessibilityIdentifier`, `accessibilityLabel`, `isAccessibilityElement`.
- Android: `testID` becomes the accessibility node's `viewIdResourceName` through an `AccessibilityDelegateCompat` (what Maestro and UiAutomator read as `resource-id`), `accessibilityLabel` becomes `contentDescription`, `accessible` becomes focusable.

Not covered yet: `accessibilityState`.

Tracking issue: #196 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0: keyboard inset on iOS

Patch file: `nitro-ui-renderer@0.7.0.patch` (`Sources/NitroUIRenderer/KeyboardInsets.swift`)

Gap: `useKeyboardInset()` reports the end of a keyboard change for one frame, then animates from the start (`0, 294, 17, 60, …` opening). The controller's `viewDidLayoutSubviews` emits the inset when UIKit lays out against the keyboard guide's end position, before `keyboardWillChangeFrameNotification` starts the display link, so it reads the guide instead of the marker's animation.

Fix: read the marker's presentation layer whenever its layer has an animation, not only while the display link runs.

Verified by recording the sign-in screen: the form moves monotonically both ways.

Remove: once NitroUI follows the keyboard animation from the first layout.

Tracking issue: #707 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0: list scrolling, sticky rows and tap/pan touch location

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as the testID entry above).

Gaps: `List` has no scroll events, no programmatic scrolling and no sticky rows, so LegendList's `onEndReached`/`onStartReached`, `onScrollBeginDrag`, `scrollToIndex`/`scrollToLocation` and `stickySectionHeadersEnabled` cannot be built on it. Tap and pan recognizers report translation and velocity but not where the touch is, which the A-Z scroller needs to pick a letter.

Fix: the nitro specs gain the members below, nitrogen is regenerated, and both platforms implement them.

- `ListView`: `onScroll(offset, contentLength, viewportLength)` and `onScrollBeginDrag(offset, contentLength, viewportLength)` properties, `scrollToOffset(offset, animated)`, `scrollToItem(id, viewPosition, viewOffset, animated)` (keeps the row aligned through later size changes until the user drags, like `anchorItem`) and `setStickyItemIds(ids)`. `List` exposes them as `onScroll`, `onScrollBeginDrag` (a `() => void` JS adapter over the 3-argument native callback), `stickyItems` props and a `ref` handle with `scrollToItem(item, options)` / `scrollToOffset(offset, options)`.
- iOS: scroll callbacks from the collection view delegate and `contentSize`; sticky rows render into an overlay cell above the collection view through the same cell renderer, pinned to the top edge (pushed out by the next sticky row). Pinning through the flow layout's attributes made `invalidateLayout` reset the self-sized rows and the content size oscillated under `scrollToItem`.
- Android: scroll callbacks from `RecyclerView.OnScrollListener` and after each layout pass (lengths from `computeVerticalScroll*`); sticky rows render into an overlay cell above the `RecyclerView` through the same cell renderer; `scrollToItem` uses `scrollToPositionWithOffset` or a `LinearSmoothScroller` that places the row at `viewPosition`.
- `TapGestureRecognizer`, `PanGestureRecognizer`: `location(inView)` (`LongPressGestureRecognizer.location` is in the touch location entry below). iOS uses `UIGestureRecognizer.location(in:)`; Android keeps the last raw touch point and maps it into the view with `getLocationOnScreen`.

Gap (nitrogen): `ListView.onScrollBeginDrag` could not be `() => void`. `nitro-ui-renderer` and `nitro-ui-navigation` each emit a public Swift bridge named `Callback_void` (`Callback<void()>`), and a new `() => void` property on the public `HybridListViewSpec` made both `-Swift.h` headers define `isUsableInGenericContext`, `TypeMetadataTrait` and `isSwiftBridgedCxxRecord` for the same C++ type, so `nitro-ui-navigation` failed to compile (`redefinition of ...`). The 3-argument signature reuses `Callback_void_double_double_double`, which only the renderer defines. Any renderer or navigation spec that adds a callback signature the other module already bridges will hit the same clash. The navigation patch's `NavigationTabsAccessory.addOnSystemSizeChangedListener` runs into it too: its listener receives only the width (`(number) => void`) because `(Size) => void` would clash with the renderer's bridge.

Tracking issue: #289 (`upstream:nitro-ui`).

Limits: sticky rows are vertical only. On Android the scroll offset and content length are the layout manager's estimates for rows that are not laid out.

## nitro-ui-renderer@0.7.0: native edge reached and SectionList

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gaps: `List` has no `onStartReached` / `onEndReached`, so every paged list subscribed to `onScroll` (a `callSync` from the UI thread on every scroll frame) and checked LegendList's thresholds in JavaScript. There is no `SectionList`, so the app flattened sections, generated keys, mapped sticky headers and implemented `scrollToLocation` itself.

Fix (specs changed, nitrogen regenerated):

- `ListView.setEdgeReachedThresholds(start, end)` and `ListView.onEdgeReached(edge, distance, viewportLength)`. `ListEdgeReachedTracker` (Swift and Kotlin) runs on the same changes as `onListScroll` (scroll, content size, viewport) and calls JavaScript only when an edge is reached. Each edge fires once within its threshold (a fraction of the viewport), and again after scrolling back out or after the row count changes. The end also fires while the content is shorter than the viewport. Nothing fires while the list has no rows or no size.
- `List` props `onStartReached`, `onStartReachedThreshold`, `onEndReached` and `onEndReachedThreshold` (default 0.5, as in LegendList).
- `SectionList` (`src/components/List/SectionList.tsx`) on `List`, with React Native's API: `sections`, `renderItem({ item, index, section })`, `renderSectionHeader`, `renderSectionFooter`, `keyExtractor`, `getItemType`, `stickySectionHeadersEnabled` (iOS by default), `ListHeaderComponent` / `ListFooterComponent` / `ListEmptyComponent`, and a ref with `scrollToLocation` (`itemIndex: -1` targets the header), `scrollToOffset` and `scrollToEnd`. Rows are keyed `<sectionKey>:header`, `<sectionKey>:item:<itemKey>` and `<sectionKey>:footer`. It turns the edge callbacks off while there are no section rows.

Gap (nitrogen): `onEdgeReached` takes three numbers, not `(edge, distance) => void`, to reuse `Callback_void_double_double_double` (see the `onScrollBeginDrag` gap above). `List` maps it to `onStartReached({ distanceFromStart })` and `onEndReached({ distanceFromEnd })`.

`RecycledList` passes the edge props through (off while `data` is empty), and the app's `SectionList` wraps the renderer's with the tab bar inset, `keyboardShouldPersistTaps` and LegendList's `drawDistance`. `edge-reached.ts` and `flatten-sections.ts` are gone; `edge-reached.harness.tsx` covers the same cases on device.

Remove: once NitroUI ships edge callbacks and a SectionList.

## nitro-ui-renderer@0.7.0 (touch location)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: gesture recognizers expose no touch position. `PanGestureRecognizer` only has `translation` and `velocity`, so a slider cannot seek to where the track is tapped.

Fix: `LongPressGestureRecognizer.location(inView)` returns the first touch in the given view's coordinates, in points, with nitrogen regenerated.

- iOS: `UILongPressGestureRecognizer.location(in:)`.
- Android: the last event's raw position mapped through `getLocationOnScreen` and the display density.

Used by `src/components/Global/components/slider.tsx` through a zero-duration long press with unbounded `allowableMovement`, which gives touch-down, move and touch-up with a position in one recognizer.

Tracking issue: #216 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (ScrollView and List scroll control, nested drags)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `ScrollView` and `List` have no way to stop touch scrolling, `ScrollView` has no `scrollTo`, and on iOS a drag that starts on either never reaches a pan recognizer on an enclosing view because the scroll view's own pan wins the race. The overlay `Sheet` could not hand a downward drag from the scroll top to drag-to-dismiss (#243). margelo/nitro-ui#1064 adds `scrollTo` and #852 lets lists disable scrolling; neither covers the nested drag.

Fix (specs changed, nitrogen regenerated):

- `ScrollView.scrollEnabled` and `List.scrollEnabled` (prop, default true) turn touch scrolling off; programmatic scrolling still works. iOS sets `isScrollEnabled`. On Android the view stops intercepting and handling touches, and a drag in progress gets an `ACTION_CANCEL` so it ends (no stuck edge effect).
- `ScrollView.scrollToOffset(x, y, animated)` scrolls to a content offset in points, clamped to the scrollable range (iOS `setContentOffset` within the adjusted inset, Android `scrollTo` / `smoothScrollTo`). Reachable through the `ref`.
- `ScrollView.onScroll` on Android reports at most once per frame, with the latest offset, instead of queueing a JavaScript call for every scroll change.
- `isNestedScrollingEnabled` (default false) on `ScrollView` and `List`: on iOS the scroll view's pan recognizes alongside a pan recognizer on an enclosing view (`AncestorPanScrollView`, `GestureRecognizerDelegate`). Android already delivers the touches to the enclosing view first, so it needs nothing there.

`Sheet.ScrollView` and `Sheet.useListHandoff()` (`src/components/Global/components/sheet.tsx`) read the scroll offset and enable the sheet's drag only while the content is at the top: a downward drag at the top drags the sheet, an upward one fails the pan and scrolls. The scroll view or list is locked with `scrollEnabled=false` while the sheet is dragged.

Upstream (tamagui, checked on Android 14 and iOS 27): Add to Playlist uses `Sheet.ScrollView` and drags the sheet from the list at its top on both platforms; the port's Add to Playlist list uses `Sheet.useListHandoff()` to match. The Context menu uses a plain `ScrollView`: on Android its rows never drag the sheet, on iOS they do while the content fits. The port's Context menu uses `Sheet.ScrollView dragHandoff={false}` to keep exactly that.

Tracking issue: #243.

## nitro-ui-renderer@0.7.0 (cubic Bézier animations)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `View.animate` only takes the four preset curves (linear, ease in, ease out, ease in-out) and `animateSpring` always starts from rest, so a sheet cannot swing open quickly and still settle softly.

Fix: `View.animateCurve(duration, x1, y1, x2, y2, animations)` animates along a cubic Bézier timing curve, with nitrogen regenerated.

- iOS: `UIViewPropertyAnimator` with `UICubicTimingParameters`.
- Android: `HybridAnimator` with a `PathInterpolator`.

Used by `src/components/Global/components/sheet.tsx` through `Easing.bezier` for iOS's sheet curve `(0.32, 0.72, 0, 1)`.

## nitro-ui-navigation@0.7.0

Patch file: `nitro-ui-navigation@0.7.0.patch`

Tracking issue: #215 (`upstream:nitro-ui`).

Gaps: the native bottom tab bar has no `tabPress` event, per-tab test IDs, selected icons or tint colours, and no bottom accessory for the miniplayer; and sheets have no `'fitToContents'` detent, which every upstream sheet uses.

Fix (specs changed, nitrogen regenerated):

- Tab presses: `NavigationTabs.addOnTabSelectedListener` is replaced by `addOnTabPressListener`, called for every press including the selected tab (iOS `shouldSelect` returns false; Android's selected listener returns false and the reselected listener also reports). The native bar never changes its selection itself: `createBottomTabNavigator` emits a preventable `tabPress` and navigates unless it is prevented or the tab is focused, as `@react-navigation/bottom-tabs` does.
- Tab bar colours: `NavigationTabs.tabBarActiveTintColor`, `tabBarInactiveTintColor` and `tabBarBackgroundColor`, exposed as the focused screen's `tabBarActiveTintColor`, `tabBarInactiveTintColor` and `tabBarStyle.backgroundColor`. iOS sets `tintColor`/`unselectedItemTintColor`, and before iOS 26 a `UITabBarAppearance` (opaque when there is a background); on iOS 26 and later the background is ignored so the bar stays Liquid Glass. Android sets the item icon and text `ColorStateList`, the active indicator (active tint at 20% alpha) and the background.
- Tab items: `NavigationScreen.tabBarSelectedImage` (`tabBarSelectedIcon`; iOS `selectedImage`, Android a checked-state `StateListDrawable`) and `tabBarButtonTestID` (iOS `tabBarItem.accessibilityIdentifier`; Android the item view's accessibility `viewIdResourceName`, which Maestro reads as `resource-id`).
- Bottom accessory: new view `NavigationTabsAccessory`, rendered by `createBottomTabNavigator`'s `bottomAccessory={({ placement }) => ...}` prop. iOS 26 and later: `UITabBarController.setBottomAccessory(UITabAccessory(contentView:))`; UIKit sizes it and the content fills `systemWidth` x `systemHeight` (`placement: 'tabBar'`, or `'inline'` while the bar is minimized, from the content view's `traitCollection.tabAccessoryEnvironment`). Before iOS 26 and on Android it sits directly above the tab bar, as tall as its content (`placement: 'aboveTabBar'`); iOS adds its height to each tab controller's `additionalSafeAreaInsets.bottom`, Android inserts it between the content and the `BottomNavigationView`.
- Tab content: on iOS the tab screens reach under the Liquid Glass tab bar and accessory, on the screen's `sceneStyle.backgroundColor`. `useBottomTabBarHeight()` and `BottomTabBarHeightContext` (React Navigation's `@react-navigation/bottom-tabs` names) give how far the bar and accessory cover the content: the tab controller's bottom safe area inset on iOS, 0 on Android, where the content ends above the bar. Stack screens with a header extend under the bottom edge (`edgesForExtendedLayout` is everything but `.top`), and the app's `RecycledList` adds a trailing row of that height, because NitroUI's native list does not inset its content by the safe area (`ScrollView` does, through `contentInsetAdjustmentBehavior: automatic`).
- Minimize on scroll: `NavigationTabs.tabBarMinimizeBehavior` (`'automatic' | 'never' | 'onScrollDown' | 'onScrollUp'`, the tab option `tabBarMinimizeBehavior`, read from the focused screen) sets `UITabBarController.tabBarMinimizeBehavior` on iOS 26 and later; Android ignores it. UIKit follows each screen's `contentScrollView(for: .bottom)`, which it does not find on its own inside the renderer's views, so the tabs observe touches (a gesture recognizer that never receives one) and set the vertical scroll view under each touch as its screen controller's bottom content scroll view.
- The `tabBar` render prop and `NavigationTabs.tabBarHidden` from the earlier JS tab bar are gone.

Bottom accessory caveats:

- The accessory is one React subtree inside `NavigationTabsAccessory`. On iOS 26 and later its size comes from UIKit (`systemWidth` x `systemHeight`, reported through `addOnSystemSizeChangedListener`, whose listener receives only the width, see the `Callback_void` note above). The navigator lays the content out at that size. `isInline` is read from the same listener, which also fires on a `UITraitTabAccessoryEnvironment` change.
- A screen's bottom content scroll view is set on the first touch inside it, so a bar that minimizes on scroll only follows scrolls that start with a touch (not programmatic scrolls such as scroll-to-top). Upstream fix: the renderer's `ScrollView` and `List` register themselves with their view controller when they move to a window, as UIKit's own scroll views do for the view controller's root view.
- Leave `bottomAccessory` out to hide the accessory: iOS 26 shows an empty capsule for an accessory whose content renders nothing.
- Before iOS 26 the accessory and the tab controllers' `additionalSafeAreaInsets.bottom` are only exercised by code review, not on a device or simulator.
- Adding a Swift file to a NitroUI package (here `HybridNavigationTabsAccessory.swift`) does not reach Xcode builds of an already-resolved package graph, which fail with `Cannot find type 'HybridNavigationTabsAccessory' in scope`. Touch `.nitro/native/nitro-ui-navigation/Package.swift` or reset Xcode's package caches; command line `nitro-ui ios` builds resolve again and are unaffected.
- Remove: once NitroUI's bottom tab navigator has tab press events, tints, selected icons, tab test IDs, a bottom accessory with an inline placement and a minimize behavior, drop these parts of the patch and keep `src/screens/Tabs/index.tsx` on its API.
- `createStackNavigator` pops to its first screen on a `tabPress` of its focused tab (as `@react-navigation/native-stack` does).
- `sheetAllowedDetents: 'fitToContents'`: `StackScreen` wraps the screen in an absolutely positioned top view with its natural height and sets `NavigationScreen.sheetFitToContents`. iOS lays the screen out below its header (`edgesForExtendedLayout = []`), uses one custom detent at the header plus that view's height and invalidates it when the view's layer bounds change; Android sizes the sheet's content container to that view's height, wraps the sheet and follows the view's layout changes.
- iOS stack screens with a visible header start below the navigation bar: `onWillShow` sets `edgesForExtendedLayout` to everything but `.top` when `headerShown`, so only the header pushes the content down and the tab bar insets tab content itself (react-native-screens does this for a non-translucent header; NitroUI has no translucent header option), and to `.all` otherwise. Without it the content was laid out under the bar.

- `'fitToContents'` header measurement (iOS): the detent resolver ran before the header was laid out, so the first detent excluded it and the sheet was as tall as the content alone. The header then took that space, the content was squeezed to the remaining few points, and the squeezed height fed the next measurement, so sheets with little content (one row) stayed collapsed to their header. The resolver now adds the navigation bar's bottom edge (or the view's top edge once laid out, whichever is larger) to the content height from the first resolve.

- Full-height modal screens (`presentation: 'modal'` without `fitToContents`, iOS): `present` sets `edgesForExtendedLayout = []` when `headerShown` (`.all` otherwise) on the screen's controller inside the modal navigation controller, so the content starts below the header as for pushed screens.

Tracking issue: #215 (`upstream:nitro-ui`). Header styling gaps: #213.

## nitro-ui-navigation@0.7.0 (stack header styling, #213)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Gap: stack headers cannot be styled like `@react-navigation/native-stack`: no title colour or font, no back title font, no title alignment, no header background, and the iOS bar is transparent at the top edge, so there is no hairline.

Fix (specs changed, nitrogen regenerated): `NavigationScreen.headerTitleColor`, `headerTitleFont`, `headerBackTitleFont`, `headerTitleAlign` and `headerBackgroundColor`, exposed as the stack options `headerTitleAlign`, `headerTitleStyle: { color, font }`, `headerBackTitleStyle: { font }` and `headerStyle: { backgroundColor }`. Fonts are bundled font asset names (as `Text.font`).

- `createStackNavigator` reads the container theme (`useTheme`) and defaults the header background to `colors.card`, the tint to `colors.text` on Android (no default on iOS: react-native-screens applies native-stack's `colors.primary` only as the bar tint, which the iOS 26 back button ignores, while here any tint colours the back chevron), and the title colour to the tint when `headerTintColor` is set and `colors.text` otherwise, as native-stack does.
- iOS: one `UINavigationBarAppearance` per screen (opaque background, so the hairline shadow shows at the scroll edge too) used as standard, scroll edge and compact appearance, with the title colour and font and the back button title font. Fonts load from the asset catalog (`NSDataAsset`).
- Android: the toolbar title takes the colour and font; `headerTitleAlign: 'center'` shows the title in a centred view of its own, as `headerTitleAlign` does in native-stack; the header background follows `headerBackgroundColor`. The toolbar gets a 4 dp elevation, the shadow `AppBarLayout` gives in native-stack. The centred title ellipsizes when it is too long.
- iOS modal screens with a header: in a sheet UIKit places the content 16 pt above the bottom of the bar, so the content sat under the bar. `StackScreen` wraps the content in a view inset by the screen's top safe area, which is that overlap; a `'fitToContents'` sheet gets the same inset on its natural-height wrapper (#357), and its detent resolver subtracts the inset from the bar's bottom so the sheet is not taller than the header plus the content. Android modal sheets draw their toolbar above the content and need no inset.

## nitro-ui-navigation@0.7.0 (Android tab bar reselect from code)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Gap: `HybridNavigationTabs.kt` rebuilds the bar's menu whenever a tab's title, icon or badge changes (the SVG tab icons arrive just after launch), then sets `bar.selectedItemId` to the selected tab. Material's `NavigationBarView` reports setting the already selected item as a reselect, and only the selected listener checked `selectingFromCode`, so every rebuild sent a `tabPress` for the focused tab and its stack popped to its first screen. A screen pushed in the first moments after launch, or while a tab badge changed, was popped at once (the Android harness tests that open Album, Playlist or Instant Mix right after the home screen appears).

Fix: the reselected listener ignores selections made from code, as the selected listener does.

Remove: once upstream guards the reselected listener.

## nitro-ui-cli@0.7.0 (harness grants Android runtime permissions)

Patch file: `nitro-ui-cli@0.7.0.patch`

Gap: `nitro-ui test` installs the Android test APK with `adb install -r`, so runtime permissions start undecided. The app asks for `POST_NOTIFICATIONS` when the player is set up (API 33+), and the system prompt then holds the window's focus for the rest of the run: no later test can show the keyboard, and nothing in a test can answer the prompt.

Fix: the harness installs with `-g`, granting the APK's runtime permissions, as a test run on a fresh emulator wants.

Remove: once `nitro-ui test` grants runtime permissions itself or takes install flags.


## nitro-ui-bundler@0.7.0, nitro-ui-harness@0.7.0 (browser resolve conditions)

- Bug: the bundler builds with Rolldown's `neutral` platform and only the `nitro-ui` condition, so package `exports` resolve to the `default`/Node entry. `axios` then pulls `lib/platform/node` and `lib/adapters/http.js` and the bundle fails with `Could not resolve 'http'` / `'crypto'`, for release, dev server and test bundles on both platforms.
- Fix: `conditionNames: ['nitro-ui', 'browser', 'import', 'default']` and `aliasFields: [['browser']]` in the resolve options of `src/buildOptions.ts` (release bundles), `src/dev.ts` (dev server) and the harness `bundleTests`. The `browser` condition and the package.json `browser` field select axios's browser build and remap its Node-only files. The `react-native` condition is not used: NitroUI is not React Native, and packages' React Native builds import `react-native` (`react-native-uuid` failed with `Could not resolve 'react-native'`).
- Patch files: `nitro-ui-bundler@0.7.0.patch` and `nitro-ui-harness@0.7.0.patch`.

## nitro-ui-renderer@0.7.0 (TextInput props), nitro-ui-navigation@0.7.0 (gestureEnabled, back button mode)

Patch files: `nitro-ui-renderer@0.7.0.patch`, `nitro-ui-navigation@0.7.0.patch` (same files as above)

Gaps: `TextInput` has no text colour, size, font, `secureTextEntry`, `autoCapitalize`, `autoCorrect`, `returnKeyType`, `clearButtonMode` or submit event; stack screens have no `gestureEnabled` or `headerBackButtonDisplayMode`.

Fix (specs changed, nitrogen regenerated):

- `TextInput`: `color`, `fontSize`, `font`, `secureTextEntry`, `autoCapitalize`, `autoCorrect`, `returnKeyType`, `clearButtonMode` and `addOnSubmitEditingListener` (React props `onSubmitEditing` and the same names). iOS maps them to `UITextField`/`UITextView` traits and `textFieldShouldReturn`; Android to `InputType` flags, `imeOptions`, `setOnEditorActionListener`. The input resigns focus after submit, as React Native does for single-line inputs. `clearButtonMode` is iOS only.
- `TextInput` autofill (ServerAuthentication, #5): `textContentType` (`'none' | 'username' | 'password'`, iOS `UITextContentType`), `autoComplete` (`'off' | 'username' | 'password'`, Android `setAutofillHints` with `AUTOFILL_HINT_USERNAME` / `AUTOFILL_HINT_PASSWORD`) and `importantForAutofill` (`'auto' | 'yes' | 'no'`, Android `setImportantForAutofill`; `autoComplete` `'off'`, also when unset, makes the input `IMPORTANT_FOR_AUTOFILL_NO` as React Native's `ReactTextInputManager` does), so iOS Keychain and Android Autofill offer credentials as in upstream. Each platform ignores the other's prop. `tabIndex` is web-only in React Native and is not ported. Tracking issue: #269.
- Android `TextInput` hint colour: NitroUI hardcoded `Color.GRAY` (#888888); React Native uses the theme hint colour, which is #666666 on white in light mode (measured on the upstream app). The default is now black at 60% alpha unless the device is in night mode (then the theme default is kept). Dark mode was not compared.
- `NavigationScreen.gestureEnabled` (iOS: enables or disables the interactive pop recognizers while the screen is on top) and `headerBackButtonDisplayMode` (iOS `backButtonDisplayMode`); both are accepted and ignored on Android.

Tracking issue: #269 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS text line box, TextInput height; no patch)

Not patched, worked around in the app: iOS `Text` puts all the leading of a taller line box above the glyphs where React Native centres them (`sizableTextMetrics`, `src/theme/tokens.ts`), and iOS `TextInput` reports 21.7 pt content height for 16 pt Figtree where RN reports 19.2 pt (explicit height in `src/components/Global/utils/Input/index.tsx`). The 22 pt line box itself is derived: Tamagui `SizableText` takes `lineHeight` from the body font at size `true` (key `4`), `round(v5NativeSystemFontSizes[4] + 5)` = 22, whatever `fontSize` is passed. Tracking issue: #281 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS layout on the pixel grid)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: iOS `LayoutNode` creates every node with `NLCreate(1)`, so frames and measured text round to whole points. React Native, and NitroUI on Android (`NLSetScale` with the display density), round to device pixels (1/3 pt on @3x). Text with the iOS `sizableTextMetrics` line box (19.4 pt plus 2.6 pt padding) was ceiled to 20 pt, so Track and ItemRow rows were 59.2 pt, and list cells snap to whole points: 177 px apart (180 px every few rows) on @3x where upstream's are 176 px (58.67 pt).

Fix: `LayoutNode` creates nodes with `UIScreen.main.scale` pixels per point. The same text now lays out at 22.33 pt as upstream's, and rows are 58.67 pt (176 px). Android is unchanged.

Tracking issue: #346 (`upstream:nitro-ui`); found in #485.

## nitro-ui-renderer@0.7.0 (iOS press recognizers block list scrolling)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: a `LongPressGestureRecognizer` with `minimumPressDuration = 0` (the press recognizer in `src/theme/pressable.ts`) recognizes on touch-down. A recognized gesture on a cell prevents the enclosing `UICollectionView`'s pan, so a drag that starts on a row never scrolls. It ends as a press, or as a long press after 500 ms. Android is not affected: `RecyclerView` intercepts the drag and the row gets `ACTION_CANCEL`.

Fix: `GestureRecognizerDelegate` lets a long press that keeps UIKit's default `allowableMovement` (10 pt) recognize together with every enclosing scroll view's pan, kept in a weak `NSHashTable`. When any of them begins, it cancels the press (`isEnabled` off and on), as a `UIButton` in a `UIScrollView` gives way. With nested lists (a horizontal list in a vertical one), a vertical drag that starts on a card in the horizontal list therefore cancels the press too. Long presses with a larger `allowableMovement` (slider, A-Z scroller, reorderable list) block the scroll as before.

Tracking issue: #342 (`upstream:nitro-ui`).

## NitroUI layout: `flex: 1` in list cells, per-side borders (no patch)

Not patched, worked around in `src/components/Global/components/Lists/list-sticky-header.tsx`. List cells are laid out with an undefined height. Under the default layout engine, a `flex: 1` child of such a cell gets height 0, where React Native's Yoga sizes it to its content. Upstream's `ListStickyHeader` is `flex={1}`, so the section headers took no space and did not show. NitroUI views also draw only a uniform `borderWidth`, so `borderBottomWidth` draws nothing. The header has no `flex-1`, and it draws its 2 pt underline as a child view. Tracking issue: #343 (`upstream:nitro-ui`).

## NitroUI layout: `flexShrink: 0` child clamped to its parent (no patch)

Not patched, worked around in `src/components/Global/components/sheet.tsx`. Under the default layout engine, a `flexShrink: 0` child of a column parent with a definite height gets the parent's height, where Yoga keeps its content size. Its overflowing children still draw, but UIKit and Android hit testing check the clamped bounds, so they get no touches. The player pager translates a `flexShrink: 0` content view by one page, so page 2 (the queue) was dead to taps and its drags fell through to the pager pan (#404). The content view gets an explicit height of `pages * frameSize`. Tracking issue: #411 (`upstream:nitro-ui`).

## nitro-ui-runtime@0.7.0 (OTA bundle, shipped)

NitroUI 0.7.0 lets the app choose the bundle it starts: `NitroUIAppDelegate.otaBundleProvider` on iOS and `NitroActivity.otaBundleProvider` on Android take an `OTABundleProvider`, whose `resolveBundle` returns the stored update. The patched `bundledJavaScriptURL`, `bundleFile` and `NitroApplication` are gone: `AppDelegate` and `MainApplication` register a `StoredOtaBundle` provider that returns `OtaBundle.storedBundleURL()` / `storedBundleFile()`, with the same source URL as before so crash reports symbolicate the same way. NitroUI also starts the embedded bundle when an update fails to evaluate, instead of crashing.

## nitro-ui-player@0.1.0 (Google Cast on iOS)

Patch file: `nitro-ui-player@0.1.0.patch`

Gap: the package builds on iOS with Swift Package Manager and ships without the Google Cast SDK (a CocoaPod upstream), so `canImport(GoogleCast)` is false, the Cast code compiles to no-ops and `Cast` reports `no_devices_available`.

Fix: `Package.swift` gets a `GoogleCast` binary target (Google Cast iOS SDK 4.8.4, the version react-native-nitro-player's `google-cast-sdk ~> 4.8` resolves to in upstream's `Podfile.lock`, dynamic xcframework from `dl.google.com`) as a dependency of the `NitroPlayer` target on iOS. The existing `#if canImport(GoogleCast)` code in `ios/core/CastSessionManager.swift` is now compiled. The dynamic xcframework is used so the SDK's resource bundles (Cast dialog UI) are embedded with the framework.

App side: `NSBonjourServices` (`_googlecast._tcp`, `_CC1AD845._googlecast._tcp`) and `NSLocalNetworkUsageDescription` in `ios/Jellify/Info.plist` already match upstream. `AppDelegate.swift` does not initialise `GCKCastContext` (the player library does, once).

Remove: once nitro-ui-player links the Google Cast SDK itself, drop the patch and its `patchedDependencies` entry.

Tracking issue: #304 (`upstream:nitro-ui`).

## nitro-ui-player@0.1.0 (playback fixes from react-native-nitro-player 1.11.1)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Gap: nitro-ui-player 0.1.0 was ported from an older react-native-nitro-player than the 1.11.1 upstream Jellify uses, so it lacks these engine fixes. Each is copied from 1.11.1's native sources; the NitroUI-specific code around them is unchanged.

- Skip to previous (Android, iOS): past 2 s it restarts the item only when the item can go back to its start. A live stream (or an unseekable stream with no duration) goes to the previous track instead of reconnecting; an unseekable transcode with a known track duration still restarts (`canRestartCurrentItem`).
- `play()` on an idle player (Android): a media-session stop or a failed load leaves ExoPlayer idle with its queue; `play()` now prepares it again instead of doing nothing.
- Saved playlist artwork (Android): `PlaylistManager.kt` saved the artwork variant's `toString()` (`Second(value=<url>)`), so saved playlists, Library Shuffle included, showed broken artwork after a cold start. It now saves the URL (`asSecondOrNull()`) and unwraps values saved by the old code when loading (`savedArtworkUrl`).
- Playback state (Android): after each batch of player events the state is re-emitted when it no longer matches what JS was last told (`reconcileStateChange`).
- Notification, Android Auto and WearOS buttons (Android): previous / next are left out when they would do nothing (a live stream alone, the last track without playlist repeat), and the ±N skip buttons when the item can't seek. They refresh on queue, timeline, command and repeat changes.
- Lock screen and Control Center commands (iOS): next stays enabled on the last track under playlist repeat, previous is disabled only for a live stream with nothing before it, and with `preferRemoteSkipIntervals` headphone, car and Siri next/previous skip by the interval on a seekable item.
- Track change reason (iOS): a track that finishes by itself is reported as `end` (was `skip`), and a temporary (play next / up next) track is announced once per item.
- Downloads (Android): each download writes `.partial/<downloadId>.part` and is renamed into place only when finished, so a partial file never counts as the track's file; resume and retry only act on a paused or failed download; a worker stopped by a pause no longer marks it failed or downloading; stale partial files are cleaned up.
- Downloads (iOS): `maxConcurrentDownloads` is kept after the app returns from the background (iOS starts queued background tasks by itself); pause and cancel start the next queued download; resume and retry only act on a paused or failed download and wait for a free slot; pending downloads start oldest first; an automatic retry respects a pause; a track shared by several downloads keeps its metadata until the last one finishes.
- Playback resumption (Android): when a resumption request (car auto-play, a headset button) gives up because nothing was loaded, the pending request is dropped, so a handler that registers later doesn't load a queue nobody asked to play.
- Playlist edits (iOS): the URL check after editing the current playlist runs on the player queue.
- Android Auto connection listeners (Android): `TrackPlayer.onAndroidAutoConnectionChange` adds a listener like the other callbacks; 0.1.0 replaced the previous one, so a second registration (the `useAndroidAutoConnection` hook's shared listener, for one) silently dropped Jellify's listener in `services/auto/android-auto`.
- media3 1.9.3 (Android): `nitro-ui.gradle` builds against media3 1.9.3, the version 1.11.1 uses (0.1.0: 1.9.0). It brings the 1.9.1–1.9.3 fixes, among them no gaps in the system media notification when `COMMAND_SEEK_NEXT` / `COMMAND_SEEK_BACK` is missing (the buttons above leave them out), no repeated retries of a `FileNotFoundException` load, and loading stops after playback ends when the current item is removed.

Not ported (react-native-nitro-player 1.11.1 has them, nitro-ui-player 0.1.0 does not):

- Google Cast: the Cast URL hooks and the receiver load tracking that goes with them are ported (see the "Cast URL hooks, #100" entry). Deliberately not ported:
  - The Android Cast route watcher (`MediaRouter` callback that treats a route gaining the receiver category late as an available device). It only changes when `Cast` leaves `no_devices_available`; Jellify's Cast button is shown in every state (`hideWhenNoDevices={false}`) and the native chooser runs its own discovery, so nothing visible changes. Verifying it needs a real receiver (#305).
  - The additive `Cast.onCastStateChange`. Jellify never calls it; the hooks and `CastButton` share one registration through `castCallbackManager`, so replacing and adding behave the same.
  - Not carrying a live stream's position across a hand-off (iOS). It applies only to items with no duration; every Jellify track has one.
- API Jellify doesn't use: `androidStopOnTaskRemoved` (with the service's re-add-session listener) and `androidShowRemoteSkipButtons` (Jellify sets neither; the defaults behave like 0.1.0), and the audio output monitor (`AudioDevices.getCurrentOutputs` / `onOutputsChange`, `useAudioOutputs`).
- Build only: the Room keep rule in `consumer-rules.pro` (only R8 under AGP 9 needs it; the app builds with AGP 8.13).
- Not applicable on NitroUI: React Native's headless keep-alive task (NitroUI has no headless tasks), `JNIOnLoad.initializeNativeNitro()` before `AnyMap` (0.1.0 stores `extraPayload` as `AnyJSON`, which round-trips nested objects, arrays, nulls and booleans like 1.11.1's `AnyMap.fromJSON`), and `startJsRuntimeIfNeeded` (#130 starts the NitroUI runtime instead).

Remove: once nitro-ui-player ships these fixes, drop this part of the patch.

Tracking issue: #332 (`upstream:nitro-ui`).

## nitro-ui-player@0.1.0 (Android build without Google Cast, #232)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Gap: `android/nitro-ui.gradle` always added `media3-cast`, `play-services-cast-framework` and `mediarouter`, and `PlaybackService` referenced `CastContext` and `CastPlayer` directly, so a FOSS build (`-Pfoss=true`) still shipped Google Play services Cast classes. react-native-nitro-player 1.10.0+ compiles Cast out when `nitroPlayerCastEnabled` is false; 0.1.0 had no such switch.

Fix: `nitro-ui.gradle` reads `nitroPlayerCastEnabled` (default: `!foss`). Only when it is true are `media3-cast`, `play-services-cast-framework` and `mediarouter` added, and the Cast sources compiled: `CastSessionController`, `NitroCastConfig`, `NitroCastOptionsProvider`, `NitroMediaItemConverter` and the new `CastBackend`, which holds what `PlaybackService.initCast` did. Otherwise the Kotlin compile tasks exclude those files and compile the new `CastUnavailable.kt` (no-op `CastSessionController` and `NitroCastConfig`, and a `CastBackend` that reports Cast unavailable). `PlaybackService` calls `CastBackend.init` and no longer imports a Cast class. The sources stay in one directory because `bun patch` cannot create new directories. The default build behaves as before; without Cast, `Cast` reports `no_devices_available` and the picker does nothing. The app's FOSS manifest already removes the options-provider meta-data, and the footer hides `CastButton` when `IS_FOSS_BUILD`.

Remove: once nitro-ui-player ships a Cast-free build option.

Tracking issue: #232 (`upstream:nitro-ui`).

## nitro-ui-player@0.1.0 (iOS queue read after a playlist edit, #508)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Gap: on iOS an edit to the current playlist syncs the player at the tail of `playerQueue` (`updatePlaylist` queues the sync from a block it queues itself), and the edit's promise resolves before that sync is queued. A `getActualQueue()` right after `addTracksToPlaylist` reads the old queue, so Play Later stored a queue without the tracks it had just added.

Fix: `HybridTrackPlayer.getActualQueue` goes through `TrackPlayerCore.getActualQueue` (`TrackPlayerQueue.swift`), which waits for one empty block on `playerQueue` before reading, so a sync queued by an earlier edit runs first. Android is unaffected.

Remove: once nitro-ui-player applies playlist edits before their promise resolves, or orders queue reads after them.

Tracking issue: #508 (`upstream:nitro-ui`).

## nitro-ui-player@0.1.0 (Cast URL hooks, #100)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Gap: nitro-ui-player 0.1.0 has no `Cast.onTracksNeedCastUrls` / `Cast.setCastUrls`, so the receiver is handed the phone's stream URL (the streaming device profile, no `api_key`, and a file path for downloaded tracks). Upstream's `src/services/cast` answers these with URLs built from the Cast device profile.

Fix (spec changed, nitrogen regenerated with nitrogen `1.0.0-alpha.nightly.137.gd4793c40b8b8`): `Cast.onTracksNeedCastUrls(callback)` and `Cast.setCastUrls(urls)`, copied from react-native-nitro-player 1.11.1 with its doc comments.

- iOS: `CastSessionManager` keeps the supplied URLs per session and loads only tracks that have one once a callback is registered; `TrackPlayerCore` asks for the current and lookahead tracks while casting (each id at most every 5 s, retried while the receiver waits); `setCastUrlsInternal` loads a waiting receiver at the hand-off position, reloads upcoming items whose URL changed, else extends the queue. Same code as 1.11.1 (`TrackPlayerCast.swift`, `TrackPlayerUrlLoader.swift`, `TrackPlayerCore.swift`, `HybridCast.swift`).
- Android: the same, with 1.11.1's receiver load tracking that goes with it (a queue change sent to the `CastPlayer` stays in flight until the receiver reports it, so URL answers, edits and skips meanwhile wait for that report instead of acting on media3's stale timeline; a 15 s timeout resends once), the connect-time pending queue and play state, and the live-stream hand-off position. `TrackPlayerCast.kt`, `TrackPlayerQueueBuild.kt`, `TrackPlayerUrlLoader.kt`, `TrackPlayerListener.kt` and `TrackPlayerTempQueue.kt` are 1.11.1's files; `TrackPlayerCore.kt`, `TrackPlayerPlayback.kt` and `HybridCast.kt` get the Cast hunks only.
- Both: `stopReceiverApplicationWhenEndingSession` is on (1.11.1 sets it), so Stop Casting in the Cast dialog also stops the receiver app.
- `onCastStateChange` keeps nitro-ui-player's replacing behaviour (the hooks register once through `castCallbackManager`).
- `CastButton` (TS): like 1.11.1's `Pressable` version it has the accessibility label `Cast` / `Casting` and 8 pt of extra touch area on every side (`hitSlop={8}`). The extra area is an outer view with padding and a negative margin, so the layout is unchanged and `layout` and `style` apply to the inner view. NitroUI only hit-tests inside every ancestor's bounds (#575), so the area is reachable only where the button's ancestors contain it. Jellify's player footer does that (see the footer entry below). 1.11.1's `accessibilityState={{ selected: isCasting }}` is left out because NitroUI views have no accessibility state (#196). Jellify draws its own icon through `renderIcon`, so the visible button is unchanged.

Not verified on hardware: no Chromecast is available; physical-device verification is #305.

Remove: once nitro-ui-player ships the Cast URL hooks, drop these hunks.

Tracking issue: #332 (`upstream:nitro-ui`).

## Player footer Cast button (app workaround, #100)

No patch: `src/components/Player/components/footer.tsx` and `src/components/Player/index.tsx`.

- `flex: 1`: upstream gives the `CastButton` `style={{ flex: 1, paddingHorizontal: 4 }}` inside a content-sized column. React Native's Yoga sizes it to its content (36.3×28.3 pt on iOS). NitroUI's layout engine collapses a `flex: 1` child of a parent with no definite height to 0 (#343). The button still draws its icon, but a zero-height view gets no touches, so the Cast button never opened the picker on Android. The footer drops `flex: 1` from the button's `layout`, which gives it its content size as in upstream.
- Hit slop: the button's 8 pt extra touch area overflows its parents, and NitroUI does not hit-test outside a parent's bounds (#575). Following #574, the footer row and the Cast column take `margin: -8, padding: 8`, and the player's controls column uses `paddingHorizontal` / `paddingBottom` instead of margins. Nothing moves, and every ancestor now contains the touch area.

Remove: when NitroUI sizes `flex: 1` like Yoga (#343) and hit-tests into overflowing children (#575).

## nitro-ui-renderer@0.7.0 (TextInput setText during IME composition)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `HybridTextInput.setText` defers the text while a composition is active (Android composing span, iOS marked text). When the composition ends the listeners first receive the old native text and the deferred text is applied silently afterwards, so a controlled input ends up with state and field out of sync (type "jerry" on Gboard, clear from JS, move focus: empty field, state "jerry").

Fix: `setText` ends the composition and applies the text immediately, as React Native does (`ReactEditText.maybeSetText`, `RCTTextInputComponentView._setAttributedString`). Android `NativeTextInputView.replaceText` removes the composing spans, resets its composition bookkeeping and restarts the input method; iOS assigns the text, which ends marked text. `pendingText` and the deferred application in `didChange` are removed on both platforms.

Remove: once NitroUI applies `setText` immediately during composition.

Tracking issue: #341 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (tabular numbers)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `Text` has no `fontVariant`, and Uniwind's `tabular-nums` class resolves to no style on NitroUI, so digits stay proportional and the player time labels and quality badge render narrower than upstream (#398).

Fix (spec changed, nitrogen regenerated): `Label.tabularNumbers`, set by the `Text` prop `fontVariant={['tabular-nums']}` (the React Native prop upstream uses).

- iOS: `UIFontDescriptor` feature settings `kNumberSpacingType` / `kMonospacedNumbersSelector`, which CoreText maps to OpenType `tnum` for Figtree.
- Android: `TextView.fontFeatureSettings = "tnum"`.

Remove: once NitroUI `Text` supports `fontVariant`.

Tracking issue: #399 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (allowFontScaling, #356)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android `Label` always sizes text in sp (`TypedValue.COMPLEX_UNIT_SP`) with no opt-out, so icon glyphs grow with the system font scale where react-native-vector-icons (`allowFontScaling = false`) keeps them in dp. iOS `Label` applies no Dynamic Type, so nothing scales there.

Fix (spec changed, nitrogen regenerated): `Label.allowFontScaling` (default true), set by the `Text` prop `allowFontScaling`, the React Native prop upstream uses. Android uses `COMPLEX_UNIT_DIP` instead of `COMPLEX_UNIT_SP` for the text size and line height when false; iOS stores the flag and ignores it.

Remove: once NitroUI `Text` supports `allowFontScaling`.

Tracking issue: #429 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (letterSpacing, #495)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `Text` has no `letterSpacing`, and the iOS label always applies the font's kerning. Upstream's Tamagui fonts set `letterSpacing: 0` for every size, which React Native on iOS passes as `NSKernAttributeName: 0`, and that turns kerning off. Kerned Figtree is narrower: "Favorite" at 14 pt bold is 52.84 pt kerned and 53.49 pt unkerned (CoreText), laid out as 53.00 pt in the port and 53.67 pt upstream, so the Gestures action chips were 1-2 px narrow.

Fix (spec changed, nitrogen regenerated): `Label.letterSpacing` (optional), set by the `Text` prop `letterSpacing`, the React Native prop. iOS adds the `.kern` attribute; Android sets `TextView.letterSpacing` to the value over the text size in em, as React Native's `CustomLetterSpacingSpan` does. `JText` passes 0, as Tamagui does.

Remove: once NitroUI `Text` supports `letterSpacing`.

Tracking issue: #529 (`upstream:nitro-ui`).

## nitro-ui-bundler: import.meta.env (patch)

- Package: `nitro-ui-bundler` 0.5.0, same patch file `nitro-ui-bundler@0.7.0.patch`.
- Bug: the bundler resolves ESM entries, so zustand's `middleware.mjs` (devtools) reaches the bundle with `import.meta.env`, which Hermes rejects with "'import.meta' is currently unsupported" and the debug (dev server) bundle fails to load. Metro avoids it upstream by resolving zustand's CJS build.
- Fix: the bundler's `define` replaces `import.meta.env` with `{ MODE, DEV, PROD }` in the dev server (`dev.ts`). The patch defines it in `buildOptions.ts` (release bundles) too.
- Remove: once the NitroUI dev server defines `import.meta.env` too.

## nitro-ui-renderer@0.7.0 (Android text width)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android a single-line `Text` can be laid out 1px narrower than the width its measure returned. At a fractional x position the layout engine's pixel-grid rounding takes the 1px off the width, the last glyph no longer fits, and `numberOfLines={1}` ellipsizes it ("Add to Playli..." in the context sheet, "Playlist" in the Library tab).

Fix: `textMeasure` in `TextMeasurement.kt` added `0.01px` to the measured width of every text, so the rounded frame was never narrower than the text. That made every single-line `Text` frame whose width is a whole number of pixels 1px wider than upstream (Gestures chip glyph boxes, #597). Once Starlight rounded text like Yoga (floor the origin, ceil a fractional far edge, #652) the slack was no longer needed for `Text`: `textMeasure` returns `measuredWidth / density` again. A `TextInput` keeps the fraction: its upstream frame is one pixel wider than the editor's measured text (`text.harness.tsx`, "draws TextInput size ..."). iOS is unaffected.

Rounding: the measured width is a whole number of pixels, and `measuredWidth / density` multiplied back by the density in float can land just above it (352 / 2.625 * 2.625 = 352.00003), which the pixel grid then ceils to the next pixel: "Play it again" at 24 sp was 353 px against upstream's 352, "Recent Artists" at 28 sp 490 against 489. `textMeasure` takes 0.001 px off a `Text` width so the ceil returns the measured pixels. A `TextInput` keeps its +0.01 px.

Tracking issue: #277 (`upstream:nitro-ui`), #597, #841.

Tracking issue: #417 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS press recognizers block enclosing pans)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: the press recognizer in `src/theme/pressable.ts` recognizes on touch-down, and the #342 fix only lets it give way to an enclosing `UIScrollView`'s pan. A `PanGestureRecognizer` on an ancestor view (the sheet's drag-to-dismiss, the player pager, row swipes) never begins once the press has begun, so a drag that starts on a button in the full player neither dismisses the sheet nor pages to the queue, and the button's press fires on release. Android is not affected.

Fix: `GestureRecognizerDelegate` applies the same rule to every `UIPanGestureRecognizer` on an ancestor view, not only scroll view pans: the press recognizes together with it and is cancelled when it begins.

Tracking issue: #431 (`upstream:nitro-ui`).

## Percent maxHeight with a List child (nitro-ui-renderer)

Not patched, worked around in `src/components/Player/components/content.tsx`. Upstream's player content is `flex={1} maxHeight='67%'` around the lyrics list. Under NitroUI a List inside a `flex: 1` parent with a percent `maxHeight` is given no rows, so the lyrics view uses three flex siblings `16.5 / 67 / 16.5` for the same centred 67% box. Tracking issue: #423 (`upstream:nitro-ui`).

## Label colour inside an animation block (nitro-ui-renderer, iOS)

Not patched, worked around in `src/components/Lyrics/line-index.ts` and `src/components/Lyrics/components/line-item.tsx`. A Label text colour set inside `animateSpring`/`animate` is not repainted on iOS (UILabel.textColor isn't animatable), so the active lyric line's colour is set directly when the line changes. Tracking issue: #426 (`upstream:nitro-ui`).

## nitro-ui-navigation@0.7.0 (iOS back button title, #381)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: on iOS the stack back button is a bare chevron. `HybridNavigationScreen.title` only sets `UIViewController.title`, and UIKit shows no title on the back button (also not with `generic`), where react-native-screens shows the previous screen title.

Fix: the `title` setter also sets `navigationItem.backButtonTitle`, so UIKit shows the previous screen title and still collapses it to a chevron when it does not fit.

Remove: once NitroUI sets `backButtonTitle` itself.

Tracking issue: #427 (`upstream:nitro-ui`).

## nitro-ui-navigation@0.7.0 (iOS back swipe onto a gestureEnabled: false screen, #460)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: `HybridNavigationStack` applied the destination screen's `gestureEnabled` in `willShow`, which also fires when an interactive back swipe starts. Swiping back onto a screen with `gestureEnabled: false` (the `Tabs` route, after sign-out with the root reset prevented) disabled the pop gesture recognizer mid-gesture and the transition stayed stuck partway. react-native-screens applies the setting of the screen being swiped away.

Fix: `willShow` skips the update while the transition is interactive, and `didShow` applies the setting of the screen that ended up on top.

Remove: once NitroUI applies `gestureEnabled` of the departing screen.

Tracking issue: #464 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android live dark-mode switch, #359)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `HybridAppearance` on Android only notifies colour scheme listeners from `onActivityAttached`, assuming a dark-mode switch recreates the Activity. Apps that declare `uiMode` in `android:configChanges` (this one does, so the Activity and its state survive) never recreate it, so `useColorScheme` keeps the launch-time value until a restart.

Fix: `HybridAppearance` registers a `ComponentCallbacks` on the application context and notifies listeners from `onConfigurationChanged` when the night-mode bit changes.

Remove: once NitroUI notifies colour scheme listeners on configuration changes itself.

## nitro-ui-navigation@0.7.0 (stack headerRight)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Gap: the stack navigator has no `headerRight` option, so React content cannot be shown in the navigation bar, where `@react-navigation/native-stack` renders it. The Album and Playlist header-right controls and the Playlist edit mode live there.

Fix (new spec, nitrogen regenerated):

- `NavigationHeaderItem` (a `View` host) and `StackNavigationOptions.headerRight?: (props: { tintColor, canGoBack }) => ReactNode`. `createStackNavigator` calls it with the route's navigation and route contexts, as native-stack does, and `StackScreen` renders the element in a `NavigationHeaderItem` laid out with `position: 'absolute'`, so the layout engine sizes it to its content. React updates the same host on re-render, so the native item is not replaced.
- `NavigationScreen` takes a `NavigationHeaderItem` child out of its content: `appendChild`/`insertBefore` keep it as the screen's header-right item instead of adding its view, and `removeChild` takes it off the bar.
- iOS: `navigationItem.rightBarButtonItem` is a `UIBarButtonItem(customView:)` whose custom view hosts the item's view at its origin and takes its size from `intrinsicContentSize`, invalidated when the layout engine sets a new frame. The screen appearance (#213) and back button title (#381) are unchanged.
- Android: the item's view is added to the screen's `Toolbar` (and a modal sheet's toolbar) with `Gravity.END` and a 16 dp end margin (the end inset native-stack's header has); it measures to the layout engine's size and is placed by the toolbar.

Not covered: `headerLeft`.

Remove: once nitro-ui-navigation ships a stack `headerRight` option.

Tracking issue: #476 (upstream:nitro-ui).

## nitro-ui-renderer@0.7.0 (Android whole-pixel font size, #352)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android `Label` and `TextInput` set the text size in sp, so they draw at `fontSize * density`, a fractional pixel size. React Native rounds the font up to whole pixels: `TextAttributeProps.setFontSize` stores `ceil(toPixelFromSP(fontSize))` (`toPixelFromDIP` with `allowFontScaling={false}`) for `Text`, and `TextAttributes.effectiveFontSize` does the same for `TextInput`. At 420 dpi a 12 pt label drew at 31.5 px instead of 32, so glyphs, widths, wrapping and ellipsis points differed.

Fix: `fontPixels` in `TextMeasurement.kt` returns `ceil(TypedValue.applyDimension(unit, size, displayMetrics))`, and `HybridLabel` (unit from `allowFontScaling`) and `HybridTextInput` (sp) set it with `COMPLEX_UNIT_PX`, including NitroUI's 17 pt default. The measure function measures the same `TextView`, so measured and drawn sizes stay equal. `iconLineBox` (#328) no longer adjusts the icon font size; it passes the size through and keeps only the line box.

Also: React Native's `CustomStyleSpan` (applied when a text run has a font family, weight or style) turns on `isSubpixelText` and `isLinearText`, so glyphs are placed at fractional positions with unhinted advances. `ReactEditText.maybeUpdateTypeface()` does the same for `TextInput` when a font family, weight, style or feature setting is set. `HybridLabel` turns on `SUBPIXEL_TEXT_FLAG` and `LINEAR_TEXT_FLAG` when it has a `font` asset or a non-regular weight, and `HybridTextInput` when it has a `font` asset, so runs of Figtree text, typed text and placeholders are drawn like upstream's to the pixel instead of drifting 1 to 3 px over a line.

Also: `ViewState.setFrame` set a text view's padding (border plus padding) with `roundToInt`, where React Native's `FabricMountingManager` (`writeUpdatePaddingMountItem`) floors the content insets. The insets are now floored.

Not covered here: a bordered `TextInput` (the app's `Input`) still started its text 1 px right of upstream's (50 px inset instead of 49). Fixed by the #502 entry below.

iOS is unaffected.

Remove: once NitroUI rounds Android font sizes to whole pixels, sets these paint flags and floors text insets.

Tracking issue: pending (upstream:nitro-ui; to be filed by the maintainer — gh issue create was refused for the coder).

## nitro-ui-runtime@0.7.0, nitro-ui-renderer@0.7.0, nitro-ui-player@0.1.0 (JavaScript without the Activity, #130)

Patch files: `nitro-ui-runtime@0.7.0.patch`, `nitro-ui-renderer@0.7.0.patch`, `nitro-ui-player@0.1.0.patch` (same files as above)

Gap: on Android, JavaScript runs only inside `NitroActivity`, so when Android Auto or a media controller binds `NitroPlayerMediaBrowserService` with the app closed, nothing registers the browse tree, search or resumption handlers. React Native starts its runtime from the service (`react-native-nitro-player`'s `startJsRuntimeIfNeeded` calls `ReactHost.start()`), and the Activity later attaches to the same runtime; nitro-ui-player made that call a no-op.

Fix:

- `nitro-ui-runtime` (Android): `HeadlessRuntime.start(context)` creates the Hermes runtime with the application context and runs the bundle the OTA provider resolves (`OTABootCoordinator.provider`, set in `MainApplication.onCreate`) when no runtime is running (Release builds; a Debug build's JavaScript comes from the dev server through the Activity). The next `NitroActivity` takes that runtime, with the bundle it runs, and only creates its window, so the process keeps one runtime.
- `nitro-ui-renderer` (Android): `AndroidHost.attachApplication(context)` gives `AndroidHost.context` the application context until an Activity attaches, so modules that read it work in a runtime a service started.
- `nitro-ui-player` (Android): `TrackPlayerCore.startJsRuntimeIfNeeded()` calls `HeadlessRuntime.start`, at the call sites react-native-nitro-player 1.11.1 uses (browse and search requests that are not SystemUI's recent-media probe, playback resumption, `playFromMediaId`, lazy URL requests). README notes updated.
- iOS needs no patch: `NitroUIAppDelegate` runs the bundle from `application(_:didFinishLaunchingWithOptions:)` in Release builds, before any scene connects, so a CarPlay-only launch has JavaScript. Debug builds wait for the dev launcher in a phone window.

App side: `MainApplication.onCreate` sets `NitroActivity.otaBundleProvider` before anything starts JavaScript, as upstream's `MainApplication` passes `jsBundleFilePath` to its `ReactHost`. `MainApplication.onCreate` calls `StorageModule.initialize`, because a headless start runs no `NitroActivityInitializer`.

Remove: once NitroUI starts JavaScript for services itself, call its API from nitro-ui-player and drop these hunks.

Tracking issue: #507 (upstream:nitro-ui).

## nitro-ui-player@0.1.0 (playback resumption after the process was killed, #516)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Gap: on Android, a headset or Bluetooth Play (`KEYCODE_MEDIA_PLAY`) or the phone's media resume card can start the app's process for the media session alone. Media3 then calls `onPlaybackResumption`, which in nitro-ui-player 0.1.0 only called `service.trackPlayerCore?.startJsRuntimeIfNeeded()`. A process the system started has no player core, so no JavaScript ran, nothing registered the resumption handler and nothing played. react-native-nitro-player 1.11.1 creates the core there first, and also gives SystemUI a resume card for the last played track.

Fix (Android), copied from 1.11.1:

- `MediaSessionCallbackFactory.onPlaybackResumption` creates the player core with `TrackPlayerCore.getInstance` when none exists and the app handles resumption, then starts JavaScript through #130's `HeadlessRuntime` (Release builds). The app's handler restores the saved queue and the session plays it.
- `NitroPlayerMediaBrowserService` persists whether the app handles resumption: `HybridAndroidAutoMediaLibrary` clears it when JavaScript starts and sets it in `onPlaybackResumption`, so the gate also works before JavaScript runs.
- Resume card: the browser service answers SystemUI's recent-media probe (`BrowserRoot.EXTRA_RECENT`) with a reserved root whose one child is the last played track (title, artist, artwork), saved on each track change by `rememberRecentTrack`. Its play button reaches `onPlaybackResumption` like a headset Play.

iOS is unaffected.

Remove: once nitro-ui-player ships 1.11.1's playback resumption, drop these hunks.

Tracking issue: #332 (`upstream:nitro-ui`).

## nitro-ui-layout-starlight@0.7.0, nitro-ui-renderer@0.7.0 (Android border width and text insets, #502)

Patch files: `nitro-ui-layout-starlight@0.7.0.patch`, `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: at 420 dpi (density 2.625) a bordered `TextInput` started its text 1 px right of upstream's, and a 1 pt border was drawn 3 px wide where React Native draws 2.625 px.

- Text inset: Starlight's `NLGetInsets` returned the border and padding of the pixel-rounded layout result, `round(x + inset) - round(x)` in pixels, which is 50 px for the `Input`'s 1 pt border plus 18 pt padding. React Native's `layoutMetricsFromYogaNode` (`react/renderer/components/view/conversions.h`) sets `contentInsets` to Yoga's unrounded `YGNodeLayoutGetBorder + YGNodeLayoutGetPadding`, and on Android `FabricMountingManager::writeUpdatePaddingMountItem` floors `contentInsets * pointScaleFactor` into the text view's padding: `floor(19 * 2.625) = 49`. iOS (`RCTTextInputComponentView updateLayoutMetrics`) applies the unrounded insets. Yoga's `roundLayoutResultsToPixelGrid` rounds frames only, never border or padding.
- Drawn border: `ViewState` gave `GradientDrawable.setStroke` `roundToInt(width * density)`. React Native's `BorderDrawable` keeps the float width for rounded borders. Upstream styles through Tamagui, whose `expandStyle` turns `borderWidth`, `borderColor` and `borderRadius` into per-edge and per-corner props, so `getFullBorderWidth()` (the `Spacing.ALL` width) is 0 and `drawRoundedBorders` takes its per-edge branch: it clips to the outer rounded rect, clips out the inner one (bounds inset by the width, radii minus the width) and fills the ring. A square border uses `roundToInt` widths: opaque colours as four antialiased lines centred at `width / 2` (integer division), translucent ones as non-antialiased bands. Under a rounded border `BackgroundDrawable` fills the rounded bounds inset by 0.8 px (`pathAdjustment`) with the outer radii; without a border or radius it fills the whole bounds. `InsetBoxShadowDrawable` insets by the float border width.

Fix: on Android (`#ifdef __ANDROID__`) `NLGetInsets` returns `GetLayoutBorder*Width() + GetLayoutPadding*()`, the unrounded values Starlight lays out with, as NitroUI's own Yoga provider (`nitro-ui-layout-yoga`) already does. `ViewState` already floors them into Android text view padding (#352), so the `Input` text starts at 49 px like upstream's. A new `BorderedDrawable` (a `GradientDrawable` that keeps the fill) draws the border as upstream's does above. It also fills a rounded bordered view inset by 0.8 px like `BackgroundDrawable`. `ViewState` and `GradientBackground` use it with the unrounded pixel width, and `borderPixels` (inset box shadows) is that float width.

iOS keeps Starlight's pixel-grid insets. `LabelView` applies them to text whose `sizableTextMetrics` padding is fractional (#281); unrounded insets would make its text rect up to about 1 px shorter or taller, moving single-line text by up to 0.5 px and clipping the last line of wrapped text, where React Native's Yoga ceils text frames instead.

Not covered:

- Upstream fills a rounded border as four overlapping quadrilaterals, so about five pixels on the inner diagonal of each corner are up to 24/255 darker than this ring fill.
- A `cornerRadius` of 0 draws a square border (whole-pixel width). React Native takes the rounded path whenever a radius is set, even 0; NitroUI cannot tell 0 from unset.
- Starlight re-applies a frame only when its rounded layout changes, so an unrounded inset that changes on a node that is not dirty (percent padding after a sub-pixel parent resize) is applied at the next layout change. Padding and border changes on text views mark them dirty and apply at once.
- Starlight rounds a child's position as `round(absolute) - round(parent absolute)`, Yoga rounds the relative position on its own (`roundLayoutResultsToPixelGrid`), so a child at a fractional pixel position can still sit 1 px off upstream when the two disagree (layout engine, not borders).

Verified by `src/components/__tests__/Global/utils/input-insets.harness.tsx`, which reads the applied text insets through the test-only `Modules/ViewInsets`.

Remove: once Starlight returns unrounded insets and NitroUI draws borders at fractional widths.

Tracking issue: #536 (upstream:nitro-ui).

## nitro-ui-navigation@0.7.0 (Android keyboard on a hidden screen, #552)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: on Android, `HybridNavigationStack` and `HybridNavigationTabs` hide the outgoing screen's fragment, which clears the focused input's focus but leaves the software keyboard open on the next screen (after sign-in, server address → sign-in, Search → result). react-native-screens hides the keyboard in `ScreenContainer.removeView` when the removed screen is the container's `focusedChild`. On iOS UIKit resigns the first responder when the screen leaves the window.

Fix: `ScreenKeyboard.kt` adds `FragmentContainerView.hideKeyboardIfFocusLeaves(active)`, which calls `hideSoftInputFromWindow(windowToken, HIDE_NOT_ALWAYS)` when the container's `focusedChild` is not the active screen's view. Both navigators call it before committing their fragment transaction.

Related (no patch): NitroUI's `TextInput` does not blur on unmount, where React Native's blurs itself when it is the focused input, so on Android the keyboard stayed open when the playlist name field unmounted on save. `src/components/Global/utils/Input` blurs its native input on unmount when it is focused.

Remove: once NitroUI hides the keyboard with a focused screen and blurs a focused `TextInput` on unmount.

Tracking issue: #553 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android images moved on screen by a translation or rendered ahead of a list, #558, #307)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `VisibleImageView` asked its loader for an image only while `getGlobalVisibleRect` was true, re-checked on attach, visibility, `OnScrollChanged` and `OnGlobalLayout`, and so missed views brought on screen by an ancestor's `translationY`. The player's queue page is the second page of the translate-based `Sheet.PagingScrollView`: its rows mount clipped below the first page, and after paging to the queue their artwork stayed on the blurhash until something else laid out or the list scrolled. iOS `CustomImageView` loads on `didMoveToWindow`; upstream's TurboImage (Coil) loads on mount.

Fix: `updateVisibility` requires an attached, shown view in a visible window with a non-zero size, without `getGlobalVisibleRect`. Nothing it checks changes on scroll, so the `OnScrollChangedListener` is gone. Rows RecyclerView detaches still drop their images. The same change makes list rows rendered ahead of the viewport (#307, entry below) load their artwork.

Verified by `src/components/__tests__/Queue/index.harness.tsx` ("loads the artwork of every row once the queue page is shown").

Remove: once NitroUI loads images of views that a translation moves on screen.

Tracking issue: #577 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (List draw distance, #307)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `List` only lays out the rows inside its viewport, so rows mount (and their images load) as they scroll in. Upstream's LegendList (3.9.2) renders `drawDistance` points around the viewport, default 250: 0.5x behind and 1.5x ahead in the scroll direction (ahead when nothing has scrolled yet). While the leading buffer would reach past the start of the list, it renders up to `viewport + 2 x drawDistance + estimatedItemSize` (default 100), measured in item space, from the first item after the header and padding (`getItemSpaceOffset`, `calculateItemsInView`, after its first 50 pt pass widens to the full distance). On a first visit to Home upstream requested 45 images on iOS (10 cards per row), Re-Jellify 19.

Fix (spec changed, nitrogen regenerated): `ListView.setDrawDistance(distance, startItemId)`, set by the `List` props `drawDistance` (default 0, so `List` keeps NitroUI's behaviour; `RecycledList` passes LegendList's 250) and `drawDistanceStartItem` (the item the start-of-list rule measures from, the first item when unset; `RecycledList` passes the first row after its header). The start-of-list rule uses `estimatedItemSize`, or LegendList's 100 when it is unset.

- iOS: `UICollectionView` only creates cells inside its bounds; returning attributes for a larger rect from the flow layout does not create more. The collection view is made longer than the list along the scroll axis (below, or right) by 1.5x `drawDistance`, or `2 x drawDistance + estimatedItemSize - offset` while the offset past the start item is under half the distance, with the same `contentInset` and scroll indicator inset on that edge (the other axis's are reset); `NativeListView` clips it. Scroll range, `onScroll`'s viewport length, `scrollToOffset`, `scrollToItem` and the anchor use the visible size (`viewport`). UIKit sizes indicator knobs by the bounds, so while the collection view is longer than the list its indicators are hidden and `NativeListScrollIndicators` draws list-sized knobs like UIKit's (3 pt, 3 pt from the edge, at least 36 pt long, black or white at 35 %, shrinking when overscrolled), inset by `NativeListView`'s safe area. They show while the list is dragged, decelerating or scrolling to an animated `scrollToOffset` / `scrollToItem`, and fade out 1.2 s after it stops (0.9 s, then a 0.3 s fade, like UIKit's). `automaticallyAdjustsScrollIndicatorInsets` is off, since the longer collection view's own safe area includes the part past the window. Cells outside the visible size are hidden from VoiceOver, and `accessibilityScroll` pages by the visible size.
- Android: the `LinearLayoutManager` overrides `calculateExtraLayoutSpace` with 0.5x behind and 1.5x ahead (swapped after scrolling back, the direction taken from the last `scrollHorizontallyBy` / `scrollVerticallyBy`), and the same start-of-list rule, with the offset read from the start item's view and the scroll in progress. Horizontal RTL lists put the extra space on the left. `setEstimatedItemSize` is stored for it.

Also (Android): artwork of rows rendered ahead loads through the `VisibleImageView` change in the #558 entry above.

Also (Android, #777): like LegendList's first 50 pt pass, the first layout that holds rows uses a draw distance of at most 50 (`FIRST_PASS_DRAW_DISTANCE`), and the full distance is laid out in the message right after that layout, or at the first scroll. On Library's first open the full-distance pass bound 20 artist rows (about 10 ms each on a Galaxy M14) before the first frame; the first pass binds the viewport plus 2 x 50 + the estimated row height, and the rest follow right after the first draw. Rows outside the viewport draw nothing, so settled pixels are unchanged.

Not covered: iOS renders nothing behind the viewport (UIKit drops cells as they leave it) and always renders ahead below or right, also after scrolling back and in right-to-left layouts (the app has no right-to-left localization on iOS); LegendList keeps 0.5x behind and swaps sides after scrolling back. Neither platform reproduces LegendList's backward buffer for a list first shown scrolled past `drawDistance` (Queue's `initialScrollIndex`), on iOS, or its 50 pt first pass before widening to the full distance on iOS.

Remove: once NitroUI's `List` has a draw distance of its own.

Tracking issue: #475 (upstream:nitro-ui).

## nitro-ui-renderer@0.7.0 (iOS empty text height, #548)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: the iOS label measured an empty string as 0 x 0 (`UILabel.sizeThatFits`). React Native measures empty text as one line of a placeholder `"I"`, zero wide (`TextLayoutManager.mm`, `ensurePlaceholderIfEmpty_DO_NOT_USE`); NitroUI's Android `TextView` already measures one line. Library › Artists rows render an empty genres line for artists without genres, so they were 58 pt (174 px) instead of upstream's 58.67 pt (176 px).

Fix: when the text is empty, `afterUpdate` measures `"I"` with the label's attributes into `LabelView.emptyLineHeight`, and the measure function returns that height with zero width.

Verified by `src/components/__tests__/Global/components/text.harness.tsx` ("Empty text") and `item-row.harness.tsx` ("keeps an empty genre line in an artist row").

Remove: once NitroUI measures empty text as one line on iOS.

Tracking issue: #591 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (pull-to-refresh indicator stays after onRefresh, #581)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: a pull puts the native control (`UIRefreshControl`, `SwipeRefreshLayout`) into its refreshing state, but `ListHost` only calls `setRefreshControl` when a `refreshControl` field changes. A list whose `refreshing` stays `false` through the refresh (upstream binds Playlist, Album, Artist and the item lists to the query's `isPending`) kept its spinner on screen until something else changed the prop. React Native's `RefreshControl` is controlled: after `onRefresh` it re-renders and sets the native state back to the `refreshing` prop, so upstream's spinner goes away once the pull is handled.

Fix: `List` hands the native control a stable `onRefresh` that calls the caller's `onRefresh` and then, after a 0 ms timer and a microtask, sets the native control back to `refreshing: false` if the prop is still `false`. The delay lets state updates queued by `onRefresh` commit first (TanStack Query notifies on a 0 ms timer, and React renders that external-store update in a microtask, which NitroUI may only drain after a whole batch of expired timers), so a list bound to `isFetching` keeps the spinner from the pull until the refetch ends, without the end-then-programmatic-begin of React Native (which NitroUI iOS would not show, #344). `src/components/Artist/index.tsx` no longer needs its own `pulled` flag and binds `refreshing` to `fetchingAlbums` like upstream.

Verified by `src/components/__tests__/Global/components/Lists/refresh-control.harness.tsx`.

Remove: once NitroUI's `refreshControl` follows the `refreshing` prop after `onRefresh`.

Tracking issue: #595 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS rows after a taller header, #586, #455)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: rows after a header taller than `estimatedItemSize` took the header's height (100 pt header, 50 pt rows: rows at 100, 200, 300 and 400 pt instead of 100, 150, 200 and 250). Android was not affected.

Mechanism (traced with logging in the flow layout and cell): UIKit asks a self-sizing cell for its preferred attributes after binding it, and acts on the answer only when it differs from the cell's current frame. The header and the first rows are bound in one pass while every item sits at the 50 pt estimate. The header measures 100 pt: UIKit calls `shouldInvalidateLayout(forPreferredLayoutAttributes:withOriginalAttributes:)`, whose default returns false, and records the size anyway in a later, coalesced invalidation. The rows measure 50 pt in 50 pt frames, so UIKit neither records them nor calls that method. The flow layout then lays out every unrecorded item at an estimate taken from the average of the recorded sizes (100 pt, later 66.67 and 58.33 pt as more rows are recorded), which moves those rows into 100 pt frames, and UIKit doesn't ask their cells again. A header that grows in place (#455) leaves the rows after it at the old estimate the same way.

Fix: `NativeListFlowLayout.shouldInvalidateLayout(forPreferredLayoutAttributes:withOriginalAttributes:)` returns true. UIKit still calls it only for a measured size that differs from the frame. Each true adds an immediate invalidation, whose context lists nearly every item, and UIKit then asks the visible cells for their preferred attributes again: the stretched rows now measure 50 pt in 100 pt frames, differ, and are recorded. In the trace the rows are corrected about 12 ms after the header is measured, in the same layout pass. Cost: one extra invalidation per changed size; Time Profiler runs while flinging Library › Tracks (634 rows), a 324-row playlist and the Artist, Album and Playlist screens showed no difference beyond run-to-run noise.

Verified by `src/components/__tests__/Global/components/Lists/lists.harness.tsx` ("keeps rows their own height after a taller header", with the default and a zero draw distance, and "moves rows after a header that grows in place").

Remove: once NitroUI's iOS `List` re-measures rows whose frame changed after their cell reported its size, or keeps their measured size when the estimate changes.

Tracking issue: #586 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android list cells clip their content, #557)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android a View's `clipChildren` clips each child to that child's own bounds, and neither the RecyclerView nor `HybridListView.CellView` turns it off, so every cell's content is clipped at the cell edge. Box shadows inside a cell are cut off there (the horizontal card rows' first card shadow ended 4 pt from the list edge). iOS cells and React Native views don't clip.

Fix (Android): `recyclerView.clipChildren = false` and `clipChildren = false` in `CellView.init`, like `NitroViewGroup`. The list still clips at its own bounds through the shell's `overflow: 'hidden'`. iOS is unaffected.

Remove: once NitroUI list cells stop clipping on Android, drop these hunks.

Tracking issue: #565 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS wrapped text width, #613)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: on iOS a Text that wraps measured as wide as its longest line (`UILabel.sizeThatFits`), so in a parent with `alignItems: 'center'` or `'flex-start'` it was narrower than the width it was offered and sat inset. React Native gives wrapped text the full offered width (`RCTTextLayoutManager.mm`, `_measureTextStorage`: `if (textDidWrap) size.width = textContainer.size.width`), and NitroUI's Android `TextView` already does. Search's wrapped "No results found…" paragraph was 355.667 pt wide at x 23.333 instead of upstream's 366 pt at x 18.

Fix: `afterUpdate` stores the text's single line height (`lineHeight` or the font's, no extra layout pass) in `LabelView.singleLineHeight`, and in `AtMost` width mode the measure function returns the offered width when the measured height exceeds 1.5 lines. Text that fits on one line keeps its own width.

Verified by `src/components/__tests__/Global/components/text.harness.tsx` ("Text width") and `src/components/__tests__/Search/search.harness.tsx` ("lays the no results message … out in upstream's pixels").

Remove: once NitroUI's iOS label gives wrapped text the full offered width.

Tracking issue: #651 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android box shadow lost after its view was hidden, #615)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `BoxShadowRenderer` records each shadow into its own `RenderNode` and records again only when the view's size, border, corners or density change. Android discards a `RenderNode`'s display list once nothing draws it (see `RenderNode.hasDisplayList`), which happens to every node of a screen while another tab is shown. When the view was drawn again it drew the emptied nodes, so the shadow was gone: the Library header's shadow above the top tabs disappeared after switching to Settings and back (`#c4c3c4` became `#eaeaea`, only the bar's elevation left), with or without a dark-mode switch. iOS draws box shadows with `CALayer` shadows, which have no such cache.

Fix: `update` records the nodes again when any of them has no display list.

Verified by `src/components/__tests__/Library/tab-bar.android.harness.tsx`, which reads the screen column above the top tabs through the device server's `/screen-column` endpoint.

Remove: once NitroUI re-records discarded box shadow nodes.

Tracking issue: #625 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android pull-to-refresh indicator tinted, #641)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `HybridListView.kt` applied `refreshControl.tintColor` to `SwipeRefreshLayout` (`setColorSchemeColors`). React Native's `RefreshControl.tintColor` is iOS-only; Android's indicator only changes with `colors` / `progressBackgroundColor`, which upstream never passes. Upstream's Android indicator is the default black arrow on the light circle, the port's was `theme.primary` (purple) on Home, Discover, Playlists, Album, Artist and the section lists, and `theme.success` on Instant Mix.

Fix: Android no longer applies `tint`, so `SwipeRefreshLayout` keeps its default colours. iOS still sets `UIRefreshControl.tintColor`. NitroUI has no Android colour props; nothing in Jellify needs them, so the patch adds none.

Verified on an Android cloud emulator (Pixel 8, API 34) against upstream; `src/components/__tests__/Global/components/Lists/refresh-control.harness.tsx` checks the tint still reaches the native control (iOS), including after a pull resets the indicator.

Remove: once NitroUI applies `tintColor` only on iOS.

Tracking issue: #643 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS empty text measuring, #603)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `HybridLabel` calls `sizeThatFits` in its measure function before checking whether the text is empty, and for empty text `afterUpdate` sets `attributedText` to a placeholder glyph, calls `sizeThatFits` and then sets `attributedText` again, on every update.

Fix: the measure function checks `isEmpty` first, `emptyLineHeight` is cached per font name, size, tabular-numbers flag and line height (`LabelView.emptyLineHeights`), and `afterUpdate` sets the placeholder and measures only on a cache miss, so `attributedText` is set once otherwise. Measured heights are unchanged.

Remove: once NitroUI measures empty text without the extra `sizeThatFits` and `attributedText` writes.

Tracking issue: #670 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS tabular figures font cache, #680)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: with `fontVariant: ['tabular-nums']`, `HybridLabel.afterUpdate` calls `fontDescriptor.addingAttributes` and `UIFont(descriptor:)` on every text update of each numbered row (album year, track numbers), although the result only depends on the base font.

Fix: the tabular font is cached per base font name and point size (`LabelView.tabularFonts`; the system font weight is part of the font name), so later updates reuse the same `UIFont`. The font, and so the rendering, is identical.

Remove: once NitroUI caches the tabular figures font.

Tracking issue: #680 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android BorderedDrawable draw cost, #537)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `BorderedDrawable.draw` scanned the radii, allocated the fitted radii arrays and rebuilt the outer, hole and inset-fill paths on every draw of a rounded bordered view.

Fix: the fitted radii and the paths are built once and rebuilt only when the bounds, border width or corner radii change. The clips and fills are the same calls, so the output is pixel identical.

Remove: once NitroUI caches the geometry of bordered drawables.

Tracking issue: #671 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android pull-to-refresh on a list that fits, #649 and #679)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `SwipeRefreshLayout` moves its indicator two ways. When its child starts a nested scroll, the indicator follows every unconsumed pixel of the drag; otherwise `SwipeRefreshLayout` intercepts the touch itself and moves the indicator at half the drag (`DRAG_RATE`). `RecyclerView` always starts a nested scroll, so every NitroUI list took the first path. React Native's `ScrollView` doesn't intercept a touch while its content fits and isn't scrolled, and the content view under the finger takes it, so no nested scroll starts and `SwipeRefreshLayout` takes the second path. A `ScrollView` is only as tall as its content, so a touch below the rows doesn't reach it and pulls nothing. On Library › Playlists (seven rows, which fit) the port's indicator sat about 70 px lower than upstream's for the same drag; Artists and Albums, which scroll, matched.

Fix (Android): on each touch-down the list's `SwipeRefreshLayout` checks whether the list can scroll either way. If it can't, a touch above the last row's bottom plus the bottom content padding gets no nested scroll (the half-speed drag), and, when the list sets `refreshControl.pullBelowContent: false` (Playlist, whose upstream DraxList is only as tall as its content), a touch below it gets neither a nested scroll nor the layout's own intercept, so no indicator shows and no refresh starts. Lists that scroll are unchanged. iOS is unaffected.

Verified on an Android cloud emulator (Pixel 8, API 34) against upstream; `src/components/__tests__/Global/components/Lists/refresh-control.android.harness.tsx` holds a pull on a list that fits, on one that scrolls and below rows that fit, reads the indicator's position from the screen and counts refreshes.

Remove: once NitroUI's Android list moves the refresh indicator like React Native's `ScrollView`.

Tracking issue: #667 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (List scroll hot paths, #658)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: with a draw distance, every iOS `scrollViewDidScroll` ran `updateAccessibleCells` over all visible cells (the cells drawn ahead roughly double that), re-read the draw start item's layout attributes in `updateDrawExtent`, called `indicators.show()` and, once the finger lifted, started a new `UIView.animate` through `hide()` on every frame of the deceleration. Android's `scrolledPastStartItem` built a list of the children and a second iterator on every scroll when the start item was not attached.

Fix:

- iOS: `updateAccessibleCells` still runs on every scroll event, so UI automation sees the same cells mid-fling as before, but it only writes `accessibilityElementsHidden` on a cell whose value changes, compared against a flag on the cell because reading the UIKit property goes through UIAccessibility and costs more than the unconditional write. The start item's offset is cached by content size, start item, axis and section insets, and dropped when a snapshot is applied or completes, when the content layout updates, when a cell resizes and when the layout is invalidated for an item at or before the start item. `NativeListScrollIndicators.show()` does nothing while the knobs are already shown and not fading out, and `hide()` does nothing while it is already fading, so a deceleration starts one fade, from `scrollViewDidEndDragging` / `scrollViewDidEndDecelerating`; the per-frame `hide()` in `scrollViewDidScroll` is gone. `hide()` is also called from `scrollViewDidEndScrollingAnimation` and after a programmatic offset change (`scrollToOffset`, `scrollToItem`, anchor and scroll target alignment) when the list is not being touched or decelerating, because UIKit does not send `scrollViewDidEndDecelerating` when a deceleration is cancelled that way. The knobs are shown, placed and faded as before.
- Android: `scrolledPastStartItem` walks the children with one loop and no allocation.

Remove: once NitroUI's `List` has a draw distance of its own (#475).

Tracking issue: #658.

## nitro-ui-runtime@0.7.0 (Android display cutout in landscape, #561)

Patch file: `nitro-ui-runtime@0.7.0.patch` (same file as above)

Bug: `NitroActivity` calls androidx.activity's `enableEdgeToEdge()`, which at the 1.8.x the runtime gets through `appcompat:1.8.0` leaves `layoutInDisplayCutoutMode` at `DEFAULT`. In landscape Android then letterboxes the window on the camera-cutout side, a black strip where upstream draws. React Native's `WindowUtil.enableEdgeToEdge` sets `ALWAYS` on API 30+ and `SHORT_EDGES` on API 28-29 (`dumpsys window` shows `layoutInDisplayCutoutMode=always` for upstream).

Fix: `NitroActivity.onCreate` sets the same cutout mode right after `enableEdgeToEdge()`.

Remove: once NitroUI's edge-to-edge setup draws into the display cutout.

Tracking issue: #588 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (white root view on a dark cold start, #627)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: NitroUI's `registerApp` painted the root view white (`controller.view.setBackgroundColor(0xffffffff)`) in every color scheme, and Uniwind's NitroUI bundler plugin, which resolves the app's `nitro-ui-renderer` imports to `uniwind/src/components/nitro-ui/index.ts`, ships a copy of it (`renderRoot.ts`) that does the same; that copy is the `registerApp` `src/index.tsx` actually calls. Until React's content covers it, the root is what the window shows, so with the system in dark mode a cold start showed a plain white screen between the splash and the dark Home (1-7 s on a loaded cloud emulator). React Native leaves the root to the platform: iOS's `RCTRootViewFactory` gives it `UIColor.systemBackgroundColor`, and Android's root is transparent over the Activity theme's `windowBackground`, so upstream stays dark.

Fix: NitroUI's `registerApp` sets no root background. Unistyles' `registerApp`, which `src/index.tsx` calls, wraps NitroUI's and adds nothing to the root view. iOS: `HybridWindow(scene:rootViewController:)` gives a root view without a background `.systemBackground`. Android: the root is transparent, and the app theme (`android/app/src/main/res/values/styles.xml`) sets `android:windowBackground` to upstream's `Theme.AppCompat.DayNight` background (`#FAFAFA` light, `#303030` dark), which the Android 12+ splash also uses (it was Material 3's `#141218`).

Verified by `src/__tests__/root-background.test.ts` (neither NitroUI's nor Unistyles' `registerApp` sets a root background) and cold-start recordings against upstream in `re-jellify-worktrees/evidence/issue-627/`. `Application.registerRoot` is a non-writable native static, so a harness test cannot intercept `registerApp` without replacing the harness's own root.

Remove: once NitroUI's default root follows the system color scheme.

Tracking issue: #634 (`upstream:nitro-ui`).

## nitro-ui-player@0.1.0 (Android Cast setup blocks JavaScript at startup, #650)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as above)

Bug: `NitroPlayerPlaybackService.onCreate` builds ExoPlayer and the MediaSession, then calls `CastContext.getSharedInstance(context)`, which loads the Cast framework from Google Play services (a Dynamite module) and builds the `CastPlayer`, all on the main thread. react-native-nitro-player 1.11.1 does the same, but there the main thread is only React Native's UI thread. In NitroUI the main Looper also runs JavaScript, so importing the player stalled JavaScript for the whole service setup, about 1 s of it Cast (#633's logcat).

Fix (Android): `initCast` calls `CastContext.getSharedInstance(context, Dispatchers.IO.asExecutor())`. The Cast framework's options and `MediaRouter` are still read on the main thread inside that call; the `CastContext` itself is built on the executor. When the task completes, its main-thread listener builds the `CastPlayer` and `CastSessionController` (not after `onDestroy`). ExoPlayer and the MediaSession are still built first, in upstream's order.

- The player core no longer reads the controller from the binder in `initFromService`; it registers `NitroPlayerPlaybackService.whenCastReady`, which runs at once when Cast is ready or when it becomes ready, and never when Cast is unavailable. `attachCast` then wires the controller as before (`attachCore` adopts a live session and emits the current Cast state to JavaScript).
- Until then the Cast getters return what they returned before the service bound (`no_devices_available`, not casting, no device name), and `useCastState` gets the real state from the event `attachCore` emits.
- `Cast.showCastPicker()` called before Cast is ready shows the picker once it is (if the Activity is still alive) instead of being dropped.
- Player switching needs the controller, so a session can only switch the player after it is attached, as before.

Verified with perfetto cold-start traces (player `serviceCreate` on the main thread: median 876 ms on main, 321 ms with the fix; ExoPlayer and the MediaSession still take up to about 0.6 s as in upstream), by `cast.harness.ts`, and on an Android cloud emulator against upstream (Cast button state, route picker).

Remove: once nitro-ui-player sets up Cast off the main thread.

## nitro-ui-renderer@0.7.0 (Android scroll containers made clickable by a tap recognizer, #568)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: on Android, `GestureDispatcher` sets a click listener on any view with a `TapGestureRecognizer` (or a zero-duration `LongPressGestureRecognizer`) and a long-click listener for any long press, so accessibility services can activate it. The keyboard-taps recognizer every `RecycledList` and the Privacy & Developer `ScrollView` carry (React Native's `keyboardShouldPersistTaps`) made those containers report `clickable=true`: TalkBack gave each its own focus stop and read the plain text inside it as one item. Upstream's containers are not clickable; on iOS a recognizer adds no accessibility trait.

Fix: `GestureDispatcher` installs no click or long-click listener when its view is a `ScrollView` or a list's `ListViewShell` (now `internal`). Touches still reach the recognizers through `GestureHost.observeTouch`.

Verified with uiautomator on a cloud emulator (Home and Search lists, Privacy & Developer): `clickable=false`, as upstream.

Remove: once NitroUI keeps scroll containers non-clickable or lets a recognizer opt out of accessibility activation.

Tracking issue: #630 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android JavaScript calls while the Activity is recreated, #616)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: a configuration change the Activity doesn't handle (display density, font scale) recreates it. `NitroActivity.onDestroy` marks the runtime inactive, and the new Activity activates it again in `doOnLayout`, after `window.makeKeyAndVisible()`. Native code that called JavaScript synchronously in that window crashed the app with `RuntimeException: The Android host is detached from its runtime.` Upstream's Activity is recreated and survives. Two paths did it:

- `makeKeyAndVisible` re-attaches the retained views, so each `VisibleImageView` is visible at once (it keeps its old size), and `HybridImageLoader.requestImage` called the JS `load` callback. This hit every on-screen `Image` whose loader had no cached source; `createRemoteImage` uses `allowCaching: false`, so every artwork.
- `HybridListView` posts its layout pass (`applyPendingUpdates`) on the main Handler. A post still pending while a list scrolls or takes a snapshot ran between `onDestroy` and the new `doOnLayout`, and called `onScroll` (`emit`) and the snapshot's `onApplied` (`completeSnapshot`). `completeSnapshot` also runs when the item animator ends its animations on detach.

Fix: these calls wait in `RuntimeResources.whenActive`, like NitroUI's other native-initiated JavaScript calls, and run when the runtime is active again:

- `requestImage` records its token as before and starts the load in `whenActive`; a `dropImage`, newer request or `close` that comes first cancels it.
- `HybridListView`'s posted `applyUpdate` runs `applyPendingUpdates` in `whenActive`, so its layout, cell binding, scroll emit and completion run against the state current at that time. `isApplyScheduled` stays set meanwhile, so later changes join the same pass.
- A scroll emit while the runtime is inactive is queued once and reads the offset, range and viewport when it runs; an `onScrollBeginDrag` emit while inactive is dropped. `completeSnapshot` checks the snapshot generation when it runs, so a completion for a snapshot that a newer snapshot or `clearDataSource` replaced is dropped, as before. `onRefresh` waits in `whenActive` too.
- While the runtime is active each of these takes the previous path with no extra allocation.

Reordering `NitroActivity` to activate the runtime before `makeKeyAndVisible()` (as on a cold start) matches the cold start and fixes the image path, but doesn't cover work posted before `doOnLayout` (the list calls above).

Verified by `src/components/__tests__/Global/utils/remote-image.android.harness.ts` ("loads the image again when the Activity is recreated") and `src/components/__tests__/Global/components/Lists/recycled-list.android.harness.tsx`.

Remove: once NitroUI doesn't call JavaScript while the runtime is detached.

Tracking issue: #624 (`upstream:nitro-ui`).

## nitro-ui-bundler, nitro-ui-harness: gzip the app bundle (patch)

- Packages: `nitro-ui-bundler` 0.5.0 (`src/dev.ts`) and `nitro-ui-harness` 0.5.0 (`src/host/server.ts`), in `nitro-ui-bundler@0.7.0.patch` and `nitro-ui-harness@0.7.0.patch`.
- Bug: both servers send `/app.js` uncompressed. Re-Jellify's Debug bundle is 11.2 MB (2.5 MB gzipped), and over the adb tunnel to a cloud emulator the download alone took 12-20 s of a 25-30 s cold start (#582). The Android dev launcher's `HttpURLConnection` already asks for gzip and inflates the answer.
- Fix: the servers compress the bundle once per build with `Bun.gzipSync` and answer `Content-Encoding: gzip` when the request's `Accept-Encoding` includes gzip; other clients still get the plain text.
- Measured (Pixel 8 API 34 x86_64 cloud emulator, 5 interleaved cold starts each, `am start` to the first content frame): 28.8 s without, 14.0 s with; the download went from 16.6 s to 3.4 s.
- Remove: once NitroUI compresses the bundle itself.

Tracking issue: #676 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android long press keeps the touch, #610, #611)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android a recognizer that has begun cannot keep the touch. `GestureDispatcher` observes events in `NitroViewGroup.dispatchTouchEvent` before the children get them, so the views inside the recognizer's view keep scrolling (`RecyclerView`) and refreshing (`SwipeRefreshLayout`), and recognizers on ancestors keep observing the same drag. Only `PanGestureRecognizer` calls `requestDisallowInterceptTouchEvent`. iOS gives a recognized `UILongPressGestureRecognizer` the touch, and React Native Gesture Handler cancels the native scroll view handler and disallows interception for an active handler, which is how react-native-drax's handle drag keeps upstream's list, pull-to-refresh and player pager still. In Re-Jellify the reorder long press was taken over by the player's pager (#610), and in playlist edit mode pull-to-refresh fired, a short upward drag scrolled the list and the drop did not happen (#611).

Fix (Android only): NitroUI 0.7.0's `TouchArbiter` (margelo/nitro-ui#1497, #1500) makes Android gestures exclusive like `UIGestureRecognizer`: a long press that begins fails the other possible gestures of the touch (the player's pager) and calls `requestDisallowInterceptTouchEvent`, so lists and pull-to-refresh leave the drag to it, and it fails to begin while a gesture it cannot run with is active (a swipeable row's pan mid-drag). `requestDisallowInterceptTouchEvent` only reaches scroll views above the gesture's view, so the patch keeps `GestureHost.claimTouch` for the ones below it: a delayed long press that begins (and does not yield, below) makes its `NitroViewGroup` cancel its children and keep the rest of the touch, so the list and pull-to-refresh inside `ReorderableList` cannot take the drag (`reorderable-list.android.harness.tsx`). The patch keeps one rule on top, as `GestureRecognizerDelegate` does on iOS: a long press that fails on movement (`allowableMovement` of 10 or less, the press feedback of `usePressable`) `yieldsToOthers`. Once begun it prevents no other gesture, leaves scroll views free to take the drag and is cancelled (`yieldTo`) when another gesture of the touch begins. Without it, the touch-down press feedback on every row began first and took the touch, so no list could scroll from a row. Drags built on long presses (reordering, `Slider`, `AZScroller`) allow more movement and keep the touch.

Verified by `src/components/__tests__/Global/components/Lists/reorderable-list.android.harness.tsx`, which drives a real long-press-then-drag through the device server's `/motion` endpoint (`adb shell input motionevent`) and reads the screen through `/screen-column` while a row is held: the rows that make room for it stay visible, which relies on the Android list cell clipping fix (#565, above).

Remove: once NitroUI lets a recognizer that begins keep the touch on Android.

Tracking issue: #638 (`upstream:nitro-ui`).

## nitro-ui-runtime@0.7.0 (black frame after the Android splash, #663)

Patch file: `nitro-ui-runtime@0.7.0.patch` (same file as above)

Bug: on a cold start the system removes the Android 12+ splash as soon as the Activity reports its first frame drawn, not when that frame's buffer exists. `NitroActivity` holds the splash until the tree is laid out and only then lets the first draw happen, so that first frame holds the whole tree. Its RenderThread work (offscreen layers, shader compilation) takes up to seconds on a loaded cloud emulator, and until it finishes the window has no buffer: SurfaceFlinger shows the window layer with `buffer=0x0`, which is pure black. Measured on a Pixel 8 x86_64 API 34 emulator, signed in, Release: black for 1.0 to 1.8 s in 5 of 8 cold starts. Upstream's first frame is a bare window, so it has a buffer at once and shows the window background instead.

Fix: on a cold start the Activity's content container is `INVISIBLE` until the first draw has happened, then `VISIBLE` again from a `post`. The first frame is the window background only, so the system removes the splash onto it, as it does in upstream, and the tree's frame renders over a visible buffer. Setting the container's alpha to 0 instead does not work: the layers of an alpha 0 subtree are still rendered. Time to content is unchanged (median 7.1 s against 7.35 s from the start of the launch in 8 interleaved cold starts each; `am start -W` 4.0 s against 4.9 s).

Verified by `src/__tests__/first-frame-gate.test.ts` and interleaved cold-start recordings in `re-jellify-worktrees/evidence/issue-663/`.

Remove: once NitroUI draws a content-free first frame itself, or holds the splash until the first frame has been presented.

Tracking issue: #682 (`upstream:nitro-ui`).

## nitro-ui-runtime@0.7.0, nitro-ui-renderer@0.7.0 (Android first frame before JavaScript, #786)

Patch files: `nitro-ui-runtime@0.7.0.patch`, `nitro-ui-renderer@0.7.0.patch` (same files as above)

Gap: `NitroActivity` held the Android 12+ splash until the JavaScript tree existed, so the Activity's first frame was drawn only after the runtime had been created, the bundle evaluated and the window shown, all inside the first layout pass. Displayed therefore included the whole JavaScript start, and the first layout pass called `RuntimeLibrary.load()`, which blocks the main thread on the background library load when that has not finished.

Fix: on a Release cold start on Android 12+ the splash is no longer held for the first frame, so the Activity draws a bare window at once and the system hands the splash to the Activity (the exit listener stores the view). JavaScript starts from a `post` after that first draw, once `RuntimeLibrary.whenLoaded` reports the native library loaded, so the main thread never waits for it. A pre-draw gate on `HybridWindow.shouldKeepSplashScreen(waitForLists = false)` (new parameter, default `true`, in the renderer patch) finds the first frame that draws the laid-out tree, the chrome; the splash view is removed from the first `Window.addOnFrameMetricsAvailableListener` callback registered in that pre-draw, which fires after the frame has been rendered, so a slow first render (cold shader cache, software GL) keeps the splash on screen instead of a blank window (the reason #778 was closed; `registerFrameCommitCallback` was not enough, it fires when the draw commands reach the RenderThread). The splash is also removed after 4 s if that frame never comes. Debug builds, Android 11 and older and Activity recreation keep the earlier behaviour (the #663 `INVISIBLE` container).

JavaScript starts once the system has handed the splash view to the exit listener (about 30 ms after the first draw), or after 300 ms if it never does: the system drops the splash 2 s after the first draw unless the main thread has taken the view over, and starting the runtime blocks the main thread, so a start longer than 2 s (cold first launch, slow device) showed a blank window until content.

Caveat: the splash is released before the list cells are laid out, as before, so the first visible Home frame is the chrome with a spinner and the lists follow.

Verified by `src/__tests__/first-frame-gate.test.ts` and cold-start measurements on a Galaxy M14 in the pull request.

Remove: once NitroUI starts its JavaScript after the Activity's first frame itself.

Tracking issue: #786.

## nitro-ui-navigation@0.7.0 (Android stack screen cutout padding, #604)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: `NavigationStackScreenView.updatePadding()` pads the whole screen view, header and content, by the left and right system bar and display cutout insets when the header is shown. In landscape the content starts about 44 dp from the edge, where `@react-navigation/native-stack` insets only the header and lets the content run under the cutout.

Fix: the top inset stays a padding of the screen view, and the left and right insets are the toolbar's padding only.

Remove: once NitroUI's stack screen insets only the header horizontally.

## nitro-ui-renderer@0.7.0 (List `onScroll` name clash)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

NitroUI 0.4.0 added its own `List` `onScroll` (`ScrollEvent` with `contentOffset`, wired through `setOnScroll`). This patch already gave `List` an `onScroll` with `ListScrollEvent` (`offset`, `contentLength`, `viewportLength`) that the app's lists rely on. The patch keeps its `onScroll` on `List` and drops NitroUI's `onScroll` prop and `useOnScroll` from `List.tsx`. NitroUI's native `setOnScroll` stays. The patch's native `ListView` property is `onListScroll`: named `onScroll`, its setter had the same JVM signature as `setOnScroll` and the same name in the generated C++. NitroUI's `onScroll` field is renamed to `scrollEvent` in `HybridListView.kt` and `NativeListCollectionView.swift`, where it collided with the patch's own `onScroll`. The two iOS `scrollViewDidScroll` implementations are one method that does both.

Remove: when the patch's list scroll events move to NitroUI's `setOnScroll`, or NitroUI reports content and viewport lengths.

## unistyles@0.1.0 (Text drops letterSpacing, allowFontScaling and fontVariant)

Patch file: `unistyles@0.1.0.patch`

Gap: Unistyles' own Text host (`UnistylesText` in `src/host/views.ts`), which the `unistyles/bundler` plugin compiles `<Text>` from `unistyles` to, has setters for `text`, `numberOfLines`, `ellipsizeMode`, `iosRenderer` and `gestureRecognizers`, and writes the typography it resolves (`color`, `fontSize`, `fontWeight`, `font`, `textAlign`, `lineHeight`). Every other prop goes to NitroUI's shared `viewPropsSetters`, which have no setter for `letterSpacing`, `allowFontScaling` or `fontVariant`, so they were dropped. `JText`'s `letterSpacing={0}` (upstream's unkerned text) and `fontVariant={['tabular-nums']}`, and the icon glyphs' `allowFontScaling={false}`, had no effect.

Fix: the three setters from NitroUI's `Text` (`components/Text.tsx`), `fontVariant` included as this repository's `nitro-ui-renderer` patch defines it (`Label.tabularNumbers`).

Verified by `src/components/__tests__/Global/components/text.harness.tsx`: the kerned and unkerned widths of "Favorite" differ again on iOS.

Remove: once Unistyles' Text forwards every NitroUI Text prop.

## nitro-ui-navigation@0.7.0 (iOS search tab and native search field, #701)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Gap: no search tab and no native search field. The parity deviation #701 moves the Search field into the tab bar on iOS 26 and later, which needs UIKit's `UISearchTab` and a `UISearchController`.

Fix (specs changed, nitrogen regenerated):

- Tab option `role: 'search'` sets `NavigationTabs.searchTabIndex`. On iOS 26 and later the tab controller then uses `UITabBarController.tabs` in place of `setViewControllers` from its first screen on (a controller UIKit has shown through `setViewControllers` never shows its image in a `UITab` afterwards, even after `setViewControllers(nil)`): the search tab is a `UISearchTab` with `automaticallyActivatesSearch`, the others are `UITab`s that copy the screen's title, image, selected image (iOS 26.1+), badge and test ID (`UITab.accessibilityIdentifier`) whenever the screen's tab bar item changes (`HybridNavigationScreen.onTabBarItemChanged`). Presses still go to `tabPress` first, through `tabBarController(_:shouldSelectTab:)`. `NavigationTabs.addOnSelectedIndexChangeListener` reports the tab UIKit selects without a press, when the search field's close button returns to the previous tab, and `createBottomTabNavigator` navigates there without a `tabPress`. Without a search tab, or before iOS 26, nothing changes.
- Stack option `headerSearchBarOptions: { placeholder, testID, onChangeText, ref }` (named after `@react-navigation/native-stack`'s), with `SearchBarCommands` (`focus`, `blur`, `setText`, `isFocused`) on the ref. iOS sets a `UISearchController` on the screen's `navigationItem`; Return closes the keyboard. Android ignores it (no-op members).
- UIKit only moves the field into the tab bar when `automaticallyActivatesSearch` is on, and only from the `navigationItem` of the root screen of the search tab's navigation controller, which may be nested in the tab's controller as NitroUI nests a stack. A lazy tab renders that screen after UIKit tried to activate search, so the screen activates the field itself when it is the root of the selected search tab.
- `UISearchTab` is placed at the trailing end of the bar, apart from the other tabs, whatever its index.

App side: `src/components/Search/native-search-field.ts` (`isLiquidGlassSupported`) turns on the search tab and the screen's native field and hides the in-list input. `registerKeyboardInput` in `src/theme/keyboard-taps.ts` lets the first tap on a result close the native field's keyboard, as it does for the in-list input (#568).

Tracking issue: #704 (`upstream:nitro-ui`).

Remove: once `nitro-ui-navigation` has a search tab and a native search field.

## nitro-ui-renderer@0.7.0 (List draw extent loop, #720)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on iOS, `NativeListCollectionView.updateDrawExtent()` sets `contentInset` before `frame`. When the draw-ahead shrinks near the end of a list, the inset briefly shrinks the scroll range, UIKit clamps the offset, and `scrollViewDidScroll` calls `updateDrawExtent()` again with a different draw-ahead, without end. The player's Queue page, scrolled to a current track near the end of a long queue, locked the main thread and the player never opened.

Fix: `updateDrawExtent()` doesn't re-enter itself, and after setting the inset and frame it restores the offset it computed the draw-ahead for, clamped to the final scroll range.

Remove: once NitroUI's `updateDrawExtent()` can't loop through its own offset clamp.

Tracking issue: #719 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (accessibilityRole, labels of accessible views), nitro-ui-navigation@0.7.0 (Android back arrow label)

Patch files: `nitro-ui-renderer@0.7.0.patch`, `nitro-ui-navigation@0.7.0.patch` (same files as above)

Gap: an accessible view had no way to say it is a button, and its accessibility label stayed empty unless set by hand, so iOS exposed `Other` nodes with no label and Android nodes with no content description where React Native exposes `Button`s named after their text. The Android header back arrow had no content description.

Fix:
- `View` gets `accessibilityRole` (`button`, `imagebutton`, `link`, `header`, `image`, `search`, `adjustable`, `text`, `summary`, `switch`, `checkbox`, `radio`, `tab`, `none`), nitrogen regenerated. iOS maps it to accessibility traits; Android sets the node's class name, heading flag or role description.
- An accessible view without an explicit label is labelled with the text of its descendants joined with ", ", like React Native. iOS: `NativeContainerView.accessibilityLabel` computes it when VoiceOver or XCUITest asks. Android: the accessibility delegate (now installed for any accessible view or role) fills `contentDescription` on the node when asked. Nothing runs at render time, and the `accessibilityLabel` prop reads back the effective label.
- Android: the navigation toolbar's back arrow gets `abc_action_bar_up_description` ("Navigate up"), which is what React Navigation's header shows.

Not covered: the Android and iOS bottom tab bars label their items "Home" where upstream's custom bar reads "<icon glyph>, Home" (a private-use glyph no screen reader can speak); this is deliberately not copied.

Tracking issue: #764 (upstream:nitro-ui)

## nitro-ui-layout-starlight@0.7.0 (pixel grid rounding like Yoga, #652)

Patch file: `nitro-ui-layout-starlight@0.7.0.patch` (same file as the #502 entry above)

Bug: Starlight rounds every node to the nearest pixel of its absolute position (`RoundToPixelGrid`, `std::roundf`, offset = `round(abs) - round(parent abs)`). Yoga rounds each node's offset in its parent on its own and rounds the size from the absolute far edges (`PixelGrid.cpp`, `roundLayoutResultsToPixelGrid`). It also marks every node with a measure function as `NodeType::Text`: that offset is floored, and the far edges are ceiled when the size is fractional (floored otherwise), so measured text never loses a row. Text centred onto a half pixel therefore landed 1 px lower than upstream on iOS (Home's "Play it again" and "Your Playlists" headers: y 318.333 against 318.000, and 517.333 against 517.000) and its frame was 1/3 pt too short or tall.

Fix: every node below the root rounds like Yoga: offset = the nearest pixel (the floor for measured text) of its offset in the parent, size = rounded far edge minus rounded origin of the absolute position (ceiled far edge and floored origin for measured text), with Yoga's tolerance so a position that is half a pixel up to float noise rounds up. The content insets of measured text are the nearest pixel of the unrounded padding plus border (`round(abs + padding) - round(abs)` breaks once the frame floors); other insets are unchanged. List items and nodes fixed inside a list keep the previous rounding, because their absolute origin is reset to the row. Descendants of a row use the row's origin: that only affects sizes, and rows start on whole pixels, so it changes nothing.

Icon glyphs (`IconGlyph`) give the label the whole icon box on iOS (fixed size, the baseline shift as top padding), so React Native's 34.333 pt label frame (its measured text is a pixel taller than NitroUI's) and its y are reproduced.

Verified on an iPhone 17 Pro simulator and a Pixel 8 emulator (Release, local fixture, `evidence/issue-602/m06`) against the upstream app; `text.harness.tsx` ("Text layout rounding").

Remove: once Starlight rounds nodes like Yoga.

## nitro-ui-renderer@0.7.0 (Android empty text, #602)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: an empty `Label` measured the natural line of its own font (Figtree, 45 px at 2.625). React Native lays an empty `Text` out with the system font and no line box (43 px for the 14 sp row text on a Pixel 8), so the empty genres line of Library › Artists rows was 2 px taller than upstream's.

Fix: `HybridLabel.applyFont()` uses `Typeface.DEFAULT` while the text is empty, and the `text` setter marks the font for update when the label switches between empty and not.

The 152.67 px row pitch of Library › Artists is not a text layout difference: upstream's artist rows are artwork bound (152 or 153 px high) and its list spaces them about 152.7 px apart, leaving 0 to 1 px gaps between rows (`evidence/issue-602/m06/a-Artists-up06-full.xml`), while the artist name stays 25 px below its row top in both apps.

Remove: once NitroUI measures empty text like React Native.

## nitro-ui-navigation@0.7.0 (iOS tab icon loaded after the tab bar is torn down, #728)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: `HybridNavigationScreen.loadTabBarIcon(from:apply:)` awaits the image loader in a `Task` and then sets `tabBarItem.image` or `selectedImage`. When the navigator unmounts first, `HybridNavigationTabs.removeFromParent()` has already removed the tab bar, UIKit's `UITabBarItem` still points at its freed item view through an `unowned` reference, and the late assignment aborts in `swift_abortRetainUnowned` (`-[UITabBarItem _setInternalTemplateImage:]`). The screens stay alive after the tab bar is gone, so the loader's weak-self check passes. The Year selection harness (`src/screens/__tests__/YearSelection/index.harness.tsx`) hit it in every run on an iOS 27.0 simulator.

Fix: `HybridNavigationTabs` marks its screens `isTabBarDetached` in `removeFromParent()` (and clears it in `attachTo`, new screens inherit it). A detached screen still keeps the loaded image in `tabImage` / `tabSelectedImage` but leaves `tabBarItem` alone; re-attaching writes them to the item. Android has no such path: icons are stored as drawables and applied through `onTabBarItemChanged`, which `removeChild` clears.

Remove: once `loadTabBarIcon` doesn't touch the `UITabBarItem` after its tab bar is gone.

Tracking issue: #728.

## nitro-ui-player@0.1.0 (iOS start-up work off the launch path, #735)

Patch file: `nitro-ui-player@0.1.0.patch` (same file as the entries above)

Gap: NitroUI runs the app's JavaScript on the main thread during launch, and loading `nitro-ui-player` constructs `TrackPlayerCore` and `DownloadManagerCore` right there. `TrackPlayerCore.init` called `AVAudioSession.setCategory` synchronously and `DownloadManagerCore.init` created the background `URLSession` (a round trip to nsurlsessiond) synchronously: about 10 ms of the main thread before the first frame.

Fix: `setupAudioSession()` runs on the player queue ahead of `setupPlayer()`, and `restorePendingDownloads()` runs in a barrier block on the download queue, which also serialises the lazy `backgroundSession` creation with the other users of it. The Cast manager is created as before.

Remove: once `nitro-ui-player` keeps these off the thread that loads the module.

Tracking issue: #747 (`upstream:nitro-ui`).

## nitro-ui-navigation@0.7.0 + nitro-ui-renderer@0.7.0 (Android first Home frame: fade layers, #685)

Patch files: `nitro-ui-navigation@0.7.0.patch`, `nitro-ui-renderer@0.7.0.patch` (same files as above)

Bug: on an Android cold start the first Home frame drew its whole content through offscreen layers that upstream never creates. With `debug.hwui.skia_atrace_enabled`, the RenderThread's first content `DrawFrames` showed two full-window layers (1080x2126 and 1080x2400) and one 284x402 layer per list cell, and spent about 2 s in `flush layers` (the main thread blocks in `draw -> postAndWait` meanwhile).
- `HybridNavigationStack.updateScreens` fades every transaction in with `android.R.anim.fade_in` once the stack is attached, including the transaction that adds the stack's first screen. AndroidX Fragment runs that alpha animation on a hardware layer, so the first screen of the root stack and of each tab is rendered into a layer while its first, most expensive frame is drawn.
- `HybridListView` gave the first snapshot of a list the `DefaultItemAnimator`, whose add animation fades every cell in from alpha 0; a cell with alpha between 0 and 1 and overlapping rendering also becomes a layer.

Fix (Android only): a transaction without a displayed screen (a stack's first screen) is not animated, and a snapshot applied to an empty list is not animated. Later navigation and later list updates animate as before. React Navigation's native stack and `FlatList` have no entering animation for a first screen or first rows either.

Measured effect (10 interleaved cold starts per build, perf emulator, #746 review): Home chrome 21% earlier and first artwork 12% earlier than before, offscreen layers 98 to 7, render-thread work 14 to 17% lower; `am start -W` unchanged within noise. It also matches upstream, which has no first-screen or first-row fade.

Remove: once NitroUI skips the fade for a stack's first screen and the item animation for a list's first snapshot.

Tracking issue: #745 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (Android safe-area insets stay at zero until the first layout after the view shows, #742)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: on Android a view controller's `safeAreaInsets` is the last-computed value while any ancestor is not yet visible (`View.isShown`). The insets arrive during that window and `HybridViewController` only emits from its root view's layout listener, so when the view becomes visible without a layout change `useSafeAreaInsets()` keeps returning zeros until something else lays the view out (opening the keyboard does). On a cold launch the Welcome screen then draws under the status bar and the home bar covers the Connect button.

Fix: the controller's root view emits the insets when its aggregated visibility turns visible (`onVisibilityAggregated`). It runs only on a visibility change, and `emitSafeAreaInsets()` still only notifies when the values changed.

Remove: once NitroUI emits safe-area insets when a controller's view becomes visible.

Tracking issue: #744 (`upstream:nitro-ui`).

## nitro-ui-renderer@0.7.0 (iOS list indicator: fade timing and programmatic scrolls, #596)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: the self-drawn knob of a list that draws ahead (#567) faded 0.8 s after scrolling stopped (0.5 s delay, 0.3 s fade); upstream's UIKit indicator is gone 1.2 s after the finger lifts (10 fps recordings of a 1.5 s pan on the Library artists list, upstream 2.7 s from first movement to gone). It also stayed hidden for `scrollToOffset` and `scrollToItem` with `animated: true`, where UIKit shows its indicator for the length of the animation.

Fix: `NativeListScrollIndicators.hide()` waits 0.9 s before the 0.3 s fade. `NativeListCollectionView` sets `isAnimatingProgrammaticScroll` when an animated `scrollToOffset` / `scrollToItem` actually moves the offset, shows the knob from `scrollViewDidScroll` while it is set, and clears it when the animation ends (`scrollViewDidEndScrollingAnimation`), on a drag, or on the next programmatic scroll. The knob is still not shown for scrolls that are not animated, and `show()` / `hide()` still do nothing when the state doesn't change (#669).

Remove: once NitroUI's list draws UIKit-sized indicators itself.

Not covered: VoiceOver swipe navigation past rows drawn ahead and the three-finger page scroll need a physical iPhone.

Tracking issue: #596.

## nitro-ui-renderer@0.7.0 (Android: no background drawable on views that draw no color, border or corners, #787)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `ViewState` attaches a `BorderedDrawable` (a `GradientDrawable` with two `Paint`s and five `Path`s) to every view in `bind`, although most views are layout wrappers with no background. Each one then records its own background `RenderNode` and a draw op in the parent's display list on every frame it is drawn. After browsing Home, Library and an album, 27 MB of the app's native heap sat under `View.drawBackground` (heapprofd, Release x86_64), next to the drawables' own native paints.

Fix: the solid background is created and attached by `solidBackground()` the first time a color, a border width above zero or a corner radius above zero is set, and stays attached after that. A gradient still replaces it, and setting a color on a gradient view still returns to it. Views that never get any of those carry no background. `NitroViewGroup.setBoxShadows` and `MaskedViewGroup` call `setWillNotDraw(false)`, because their `draw()` overrides (shadow outsets, the mask layer) no longer run once the view group has no background drawable to clear the flag.

Remove: once NitroUI attaches the background drawable lazily.

Tracking issue: #787.

## nitro-ui-renderer@0.7.0 (iOS: programmatic refreshing shows no spinner, #344)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `HybridListView.setRefreshControl` only called `UIRefreshControl.beginRefreshing()` when `refreshing` turned `true`. UIKit leaves the content offset alone, so the control stayed above the visible content and no spinner showed for lists whose `refreshing` follows a query (the Library lists bind `isFetching`). React Native's `RCTRefreshControl.beginRefreshingProgrammatically` moves the offset first, so upstream shows the spinner.

Fix: when the list is at its top and the user is not dragging, `HybridListView` animates `contentOffset.y` to `-(adjustedContentInset.top + control.frame.height)` over 0.25 s, then calls `beginRefreshing()`, like React Native. When refreshing ends after such a move, it animates back to `-contentInset.top` before `endRefreshing()`. A generation counter drops a begin or end that a later `setRefreshControl` call superseded, and a begin that is still animating is not restarted by the next render. When `refreshing` is already `true` before the list is in a window (cold start), the begin waits for `didMoveToWindow` and then runs the same move on the next run loop. A pull the user started (`refreshing` already `true` natively) and the reset the stable `onRefresh` wrapper sends after it (#581) take the plain `endRefreshing()` path and move nothing.

Verified by `src/components/__tests__/Global/components/Lists/refresh-control.ios.harness.tsx`.

Remove: once NitroUI's iOS list reveals the control for programmatic refreshing.

Tracking issue: #344.

## nitro-ui-renderer@0.7.0 (TextInput textAlign and keyboardType, #456, #458)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `TextInput` had no `textAlign` and no `keyboardType`. Upstream centres the playlist rename field (`textAlign='center'`) and gives the OTA "PR ID" field `keyboardType='numeric'`; the port showed a left-aligned field and the default keyboard.

Fix: the spec gets `textAlign: 'left' | 'center' | 'right'` (default `left`) and `keyboardType: 'default' | 'numeric' | 'number-pad' | 'decimal-pad' | 'email-address' | 'phone-pad' | 'url'` (default `default`), regenerated with nitrogen (the generated files are in the patch), forwarded by `TextInputHost` and typed in `TextInputProps`. iOS sets `textAlignment` (the multiline placeholder follows) and `UIKeyboardType` with React Native's mapping (`numeric` and `decimal-pad` are the decimal pad). Android replaces the horizontal part of the editor's gravity and builds `inputType` like React Native (`numeric` is number | decimal | signed, `number-pad` a plain number, `decimal-pad` number | decimal, `phone-pad` the phone class, `email-address` and `url` text variations; a secure number field gets the number password variation). `Input` accepts both props.

Verified by `src/components/__tests__/Global/utils/input-text-props.harness.tsx`.

Remove: once NitroUI's TextInput has `textAlign` and `keyboardType`.

Tracking issues: #456, #458.

## nitro-ui-navigation@0.7.0 (Android: the tab bar inflates its item views 15 times at start-up, #791)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: React appends the tab screens to `HybridNavigationTabs` one by one, and every `appendChild` called `updateMenu`, which added that screen's `BottomNavigationView` menu item. Each added item makes the bar's presenter rebuild every item view, so five tabs inflated 1 + 2 + 3 + 4 + 5 = 15 item views on the main thread during a cold start. Batching inside `updateMenu` with `stopDispatchingItemsChanged`/`startDispatchingItemsChanged` (the first attempts on #791) cannot help: `NavigationBarMenu.addInternal` stops and starts dispatching around every added item itself, which ends the outer hold after the first add, and the screens arrive through separate `appendChild` calls anyway.

Fix (Android only): `updateMenu` only schedules one `rebuildMenu` with `bar.post`, which runs at the start of the bar's next traversal, before it is measured, after all the screens of the commit are appended. `rebuildMenu` holds back the bar's presenter with `NavigationBarPresenter.setUpdateSuspended` while it adds, removes and updates the items, then updates the bar once (a full rebuild only when the number of tabs changed). Titles, icons, badges, test IDs and selection are applied as before.

Measured effect (perfetto, cold start, x86_64 Release on the perf emulator, 2 starts per build): item view inflations 15 to 5 (one build with all five tabs), main-thread time in them 48 and 58 ms to 11 and 17 ms. The tab bar is pixel-identical to the previous build and exposes the same test IDs, labels and selection.

Remove: once NitroUI builds the tab bar's menu once for all its screens.

Tracking issue: #791.

## nitro-ui-navigation@0.7.0 (tab transitions that animate the outgoing screen, #240)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Gap: the tab host swapped screens without a transition (Android hid the old fragment and showed the new one; UIKit swaps the views), so JS could only animate the incoming screen. React Navigation's `animation: 'shift'` and `'fade'` animate both: for 150 ms with `Easing.inOut(Easing.ease)` the incoming screen goes from opacity 0 (and 50 points to the side of the following tabs) to rest while the outgoing one goes to opacity 0 (and 50 points to the side of the previous tabs).

Fix: `NavigationTabs` gets `tabAnimation: 'none' | 'fade' | 'shift'` (default `none`, regenerated with nitrogen) and the tab navigator's screen option `animation`, read from the focused screen. Android keeps the outgoing fragment visible during the transition and drives both views with one `ValueAnimator` (`PathInterpolator(0.42, 0, 1, 1)` for the first half of the curve and its mirror for the second), then hides it; a tab selected during a transition finishes it first. iOS returns a `UIViewControllerAnimatedTransitioning` from `tabBarController(_:animationControllerForTransitionFrom:to:)` that drives both views with a `CADisplayLink` and the same curve.

The transition takes 80 ms instead of upstream's 150 ms (#775: the port's tab switch is deliberately faster; it was 60 ms until that read as a little too fast), the same constant on both platforms. Verified by `src/screens/__tests__/Tabs/tab-animation.harness.tsx`. Re-Jellify's `withShiftTransition` wrapper, which animated only the incoming screen for 60 ms, is gone.

iOS 26 and later skip the transition to and from UIKit's search tab (`UISearchTab`): it activates its search field and keyboard as it appears, which interrupted the transition and left the screen shifted about 25 points to the left until the search field was dismissed. UIKit animates the search tab itself.

Remove: once NitroUI's tab host has a transition option.

Tracking issue: #240.

## nitro-ui-renderer@0.7.0 (touches on children outside a parent that does not clip, #575)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: NitroUI hands a touch only to views whose frame, and every ancestor's frame, contain it. Android's `ViewGroup` asks each child `pointInView` before it dispatches the touch, and UIKit's `hitTest(_:with:)` skips a view that does not contain the point, so a child that lies outside a parent that does not clip (`overflow: 'visible'`, the default) cannot be touched there. React Native reaches it (`TouchTargetHelper` on Android, `RCTView.hitTest` on iOS), so hit slop done with negative margins leaves dead bands in NitroUI.

Fix: a view that does not clip its content also contains the points of its children's overflowing parts. Android: `NitroViewGroup` and the list's `CellView` declare `pointInView(Float, Float)`, which the framework's own `pointInView` call in `ViewGroup.isTransformedTouchPointInView` reaches (hidden API, called by virtual dispatch only), and `OverflowHitTesting` looks for a visible, enabled child whose own (recursive) hit area contains the point, through the child's scroll offset and transform; both are `@Keep` because R8 removes a method that is absent from android.jar and overrides nothing it knows (release builds); a view with `clipsToBounds` (`overflow: 'hidden' | 'scroll'`), the mask view and non-Nitro groups such as lists and scroll views stay bounded. The dispatch itself is Android's, so z-order, `isEnabled` (`isUserInteractionEnabled`), interception by scroll views and `claimTouch` are unchanged. iOS: `NativeContainerView`, its shadow content view, the scroll view's content view, the list cell's content host and `NativeListCell` override `hitTest` like `RCTView`: when the view does not clip, subviews are tested even if the point is outside the bounds, topmost first. Gesture recognizers on the overflowing view receive the touch because it is the hit view. A list cell's overflow into the next row stays dead on iOS (the collection view hit-tests siblings by bounds, as React Native's does), while Android lets it through.

Verified by `src/__tests__/touch-overflow.android.harness.tsx` (real touches through the device server) and `src/__tests__/touch-overflow.harness.tsx` (every visited screen has no touch target outside the views that clip it).

Remove: once NitroUI hit-tests children outside a parent that does not clip.

Tracking issue: #575.

## nitro-ui-renderer@0.7.0 (Android box shadow drawn in one call, #621)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `ShadowMask` draws each outset shadow as a nine-slice of one cached mask bitmap, nine `drawBitmap` calls per shadow, and every call becomes its own HWUI `TextureOp`. The Home screen's cards draw about 14 shadows, so a frame carried about 126 `TextureOp`s, each costing about 0.9 ms on the emulator's software GL. Cards share one geometry, so a single whole-size mask would already be shared by all of them.

Fix: when the shadow's bounds hold at most 262144 px (512 x 512), `ShadowMask.record` rasterises the whole shadow into the cached mask and draws it with one `drawBitmap`. Larger shadows keep the nine-slice. A `BoxShadowRenderer` that has seen its view change size (sheet drags, progress bars, layout animations) goes back to the nine-slice for good, because a whole mask is keyed on the exact size and would be rasterised again for every size.

Remove: once NitroUI draws small box shadows in one call.

Tracking issue: #831.

## nitro-ui-renderer@0.7.0 (Android: setting an image does not relayout the window, #776)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: `ImageView.setImageDrawable` calls `requestLayout()` whenever the drawable's intrinsic size changes, and a list cell shows a new bitmap, or none, on every bind. Each call flagged the ancestors up to the `RecyclerView`, so the next traversal ran a full `RV OnLayout` and a measure/layout pass of the window: 272 relayouts of 0.8 ms each in a 12 s Tracks fling on the Galaxy M14, against 15 with a coloured box instead of the artwork.

Fix: `VisibleImageView` drops the layout request raised from inside `setImageDrawable`. The view's frame comes from its layout node and is measured `EXACTLY`, so a new drawable never changes its size. Requests from anywhere else still go through.

Remove: once NitroUI's image view stops requesting layout when its image changes.

Tracking issue: #776.

## nitro-ui-renderer@0.7.0 (native `ContextMenu`)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Gap: NitroUI has no native context menu.

Fix: adds `ContextMenu`, `Menu`, `MenuAction`, `MenuSection` and the other menu elements, with their specs, generated bindings and native views: `UIContextMenuInteraction` on iOS, and a popup menu on Android. `trigger='press'` opens the menu on a tap, for the more buttons. Image icons take the color of their title, so destructive actions stay red.

`LongPressGestureRecognizer` gains `onTouch(recognizer, view, down)`, called when a touch goes down and when the last one lifts or is cancelled. On iOS, a `ContextMenu` makes every recognizer under the touch wait for its long press to fail, so a press's `onLongPress` Began only arrived on release and cards, track rows and item rows showed no press. A `UILongPressGestureRecognizer` subclass reports touches as they happen, which UIKit doesn't hold back. Android reports them from its touch events. `usePressable` animates from `onTouch`. The bindings are regenerated with nitrogen.

Remove: once a NitroUI release includes `ContextMenu` and a touch callback like `onTouch`.

Tracking issue: margelo/nitro-ui#1501.

## nitro-ui-navigation@0.7.0 (Android full-window sheet and upward drags)

Patch file: `nitro-ui-navigation@0.7.0.patch` (same file as above)

Bug: a `ModalSheet` whose highest stop is the whole window (`sheetAllowedDetents: [1]`, the player) does not fill it. Material 1.14's `BottomSheetDialog` sets an insets listener on its `container` with the dialog's content, and that listener installs an `EdgeToEdgeCallback` that pads the sheet below the status bar once it reaches the top. The sheet's `BottomSheetBehavior` also pads it above the navigation bar, through a listener it sets on the sheet at the first layout. Both leave strips of the sheet's color around the screen. Clearing the sheet's own listener is not enough: the sheet fits system windows, so with no listener Android pads it by both bars.

Fix: for a full-window sheet, `onStart` replaces the container's listener after `show()` and before the first layout, and the sheet's after its first layout, each with one that passes the insets on untouched, and clears the sheet's bottom padding. The sheet's root keeps the top inset for such a sheet, so the screen insets its own content. The dialog window takes the app window's status bar icons, which the removed callback would have set from the page color.

Bug: an expanded Material sheet takes every vertical drag once it passes the touch slop, upward ones included, although it cannot move higher. A pan gesture inside the sheet (the player's pager, swiping up to the queue) never sees an upward swipe. A check in the sheet's content cannot win: the coordinator intercepts the move that passes the slop before its children see it.

Fix: `ModalSheet` creates its dialog as `UpwardDragDialog`, whose `dispatchTouchEvent` runs before the sheet. Once a drag moves half the slop, an upward drag on an expanded sheet turns `behavior.isDraggable` off until the touch ends. Downward drags still move and dismiss the sheet.

Gap: the Android sheet ignores `gestureEnabled`, so a screen cannot keep its sheet from being dragged. The player's queue page needs that: a downward drag there pages back to the player, but Material took it and dismissed the whole sheet.

Fix: `gestureEnabled` marks the sheet for an update, and `updateSheet()` sets `behavior.isDraggable` from it (an upward drag in progress restores it when the touch ends). Back and code still close the sheet. The app's player route sets it to `false` on Android while the queue page shows (`src/screens/Player.tsx`).

Remove: once NitroUI's Android sheet fills the window for a full-height detent, leaves upward drags on an expanded sheet to its content, and follows `gestureEnabled`.

## nitro-ui-renderer@0.7.0 (shadows on a software canvas)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `NitroViewGroup` and `VisibleImageView` throw (`Android shadows require a hardware-accelerated Canvas`) when drawn with shadows on a software canvas. `nitro-ui-dev`'s reload animation captures the screen by drawing it into a `Picture`, so any reload with a shadowed view on screen crashed the debug app, and kept crashing on every launch.

Fix: on a canvas that is not hardware accelerated, the views draw without their shadows. Drawing to the screen is always hardware accelerated, so only the reload snapshot loses them.

Remove: once NitroUI draws shadowed views on a software canvas, or the reload animation captures with a hardware canvas.

## nitro-ui-renderer@0.7.0 (Android taps and long presses measure movement on screen)

Patch file: `nitro-ui-renderer@0.7.0.patch` (same file as above)

Bug: `HybridTapGestureRecognizer` and `HybridLongPressGestureRecognizer` measure how far a touch moved in the view's own coordinates (`event.x`, `event.y`). A view that moves with the finger, such as the player artwork while the player's pager follows a drag up to the queue, sees no movement, so a quick flick up from the artwork counted as a tap and toggled playback.

Fix: both measure movement in screen coordinates (`rawX`, `rawY`). Drag gestures built on long presses (list reordering, the slider, the A to Z scroller) allow unbounded movement and are unaffected.

Remove: once NitroUI's Android tap and long press recognizers measure movement on screen.

## nitro-ui-dev@0.7.0 (Android reload window keeps the status bar)

Patch file: `nitro-ui-dev@0.7.0.patch`

Bug: the dev reload animation draws in a full-screen translucent `Dialog` and hides it (`Dialog.hide()`) when a reload ends, keeping it for the next one. Android still counts the hidden window as the app's top full-screen window for the system bars, and it has no light status bar appearance, so after any launch or reload of a dev build the status bar shows light icons whatever the app window asks for (white on white in light mode). Release builds have no reload window.

Fix: `ReloadSurface.hide()` dismisses the dialog instead; the next reload shows it again, which adds the window back and recreates its surface.

Remove: once nitro-ui-dev removes its reload window between reloads.

## nitro-ui-glass@0.7.0 (iOS glass views read their children's labels)

Patch file: `nitro-ui-glass@0.7.0.patch`

Bug: an accessible view without an explicit label reads its children's labels (the `nitro-ui-renderer` accessibility entry above), but only `NativeContainerView` does that. `LiquidGlassView` and `LiquidGlassContainerView` are `UIVisualEffectView`s, which keep their children in `contentView`, so an accessible glass view had no label. Buttons draw in interactive glass on iOS 26 and later, so VoiceOver read them as unlabelled buttons.

Fix: both glass views subclass `AccessibleEffectView`, which joins the labels under `contentView`. This is the upstream fix backported to 0.6.1, with one difference: the walk reads labels the way Jellify's patched `NativeContainerView` does, including from views that are not accessibility elements, since Jellify's text views aren't. Upstream's walk (margelo/nitro-ui#861) only reads accessibility elements, because upstream's `Text` is accessible by default.

Verified by `src/components/__tests__/Global/utils/button.harness.tsx` ("Button accessibility") on an iOS 27 simulator.

Remove: once NitroUI's glass views read their children's labels.

Upstream: margelo/nitro-ui#1579 (issue), margelo/nitro-ui#1580 (pull request, stacked on #861).


## nitro-ui-renderer@0.7.0 (iOS list updates during a layout pass)

Patch file: `nitro-ui-renderer@0.7.0.patch`

Bug: `HybridListView.scheduleApply` applies snapshots in a microtask, and `NitroUIDispatcher::leaveJS` runs microtasks whenever the outermost native call into JS returns. `UICollectionView` binds each cell through such a call, so an update that React commits while a cell renders was applied in the middle of UIKit's layout pass. With fewer rows, UIKit then asked the data source for an index path that was gone and crashed in `swift_getObjectType` on a null identifier (seen while searching).

Fix: `NativeListCollectionView.isBindingCells` is true during `layoutSubviews` and while a cell binds. `applyPendingUpdates` then stays scheduled and queues a new microtask from the next main queue turn.

Verified by `src/components/__tests__/Global/components/Lists/lists.harness.tsx` ("keeps its rows consistent when they shrink while a cell is being laid out"), which crashes the app without the fix.

Remove: once NitroUI's iOS `List` doesn't apply snapshots during a layout pass.

Tracking issue: https://github.com/Jellify-Music/App/issues/1821
