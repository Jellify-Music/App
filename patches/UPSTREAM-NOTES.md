# Upstream patches

## nitro-ui-renderer@0.3.0

Patch file: `nitro-ui-renderer@0.3.0.patch`

Gap: views have no `testID`, `accessibilityLabel` or `accessible` props, so Maestro selectors (`id:`, `text:`) cannot match anything.

Fix: `View` in the nitro spec gets `testID`, `accessibilityLabel` and `accessible`, with nitrogen regenerated, and the shared view prop setters forward them to every host component.

- iOS: `accessibilityIdentifier`, `accessibilityLabel`, `isAccessibilityElement`.
- Android: `testID` becomes the accessibility node's `viewIdResourceName` through an `AccessibilityDelegateCompat` (what Maestro and UiAutomator read as `resource-id`), `accessibilityLabel` becomes `contentDescription`, `accessible` becomes focusable.

Not covered yet: `accessibilityRole` and `accessibilityState`.

Tracking issue: #196 (`upstream:nitro-ui`).
