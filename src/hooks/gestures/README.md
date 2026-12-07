# Gesture hooks

RNGH-style hooks on top of NitroUI's `TapGestureRecognizer`, `PanGestureRecognizer` and `LongPressGestureRecognizer`. Pass `gesture.recognizers` to a view's `gestureRecognizers`. Callbacks run on the UI thread.

```tsx
const pan = usePanGesture({
	activeOffsetX: [-15, 15],
	failOffsetY: [-8, 8],
	onUpdate: (e) => x.set(e.translationX),
	onDeactivate: (e) => !e.canceled && settle(e.velocityX),
})
```

- `usePanGesture`: `activeOffsetX/Y` and `failOffsetX/Y` are enforced in JS with RNGH's rules (fail checked first, strict bounds); the native pan only begins when the drag is dominated by the activation axis and has not already left a fail offset, so an enclosing or nested pan can take it instead. `onBegin` fires when the native pan begins, not on touch down.
- `useTapGesture`: `numberOfTaps`; a native tap, so `onBegin`, `onActivate`, `onDeactivate` and `onFinalize` all fire on release. `onFinalize.canceled` is true when the tap lost to a competing gesture. Native slop and duration apply; there is no `maxDistance`/`maxDuration`.
- `usePressGesture`: a tap whose `onBegin` fires on touch down; it activates on release unless a competing gesture won (a zero-duration long press, cancelled by native movement past 10 pt). On iOS it is `useTapGesture`, since a recognizer that begins on touch down blocks enclosing pans there.
- `useLongPressGesture`: `minDuration` (default 500 ms), `maxDistance`; `onBegin` and `onActivate` fire when the press duration is reached, `onUpdate` on each move after that. With `minDuration: 0` and an unbounded `maxDistance` it tracks a touch from down to up. On Android a long press that activates after a nonzero `minDuration` keeps the rest of the touch, as an active RNGH handler does: the views inside it (a list's scroll and pull-to-refresh, row presses) are cancelled, and enclosing scroll views and gestures (the player's pager, the sheet) stop following the finger until the next touch down (`nitro-ui-renderer` patch). iOS already gives a recognized long press the touch.
- Every event carries `x` and `y`, the touch location in the attached view (`location(inView)` on the recognizer, added by the `nitro-ui-renderer` patch).
- `useCompetingGestures(a, b, c)`: the first gesture to activate wins and the others are cancelled until it finalizes.
- `useSimultaneousGestures(a, b)`: all may activate.
- `useExclusiveGestures(a, b, c)`: competing, plus a single tap waits 300 ms (Android's double-tap timeout; RNGH uses 500 ms) for a higher-priority multi-tap. It is not `requireToFail` for other gesture types.
- Compositions nest, e.g. `useExclusiveGestures(useSimultaneousGestures(a, b), doubleTap, tap)`.
- `ReorderableList` (`src/components/Global/components/Lists/reorderable-list.tsx`) is the drax replacement: one long-press recognizer (250 ms) on the list container that only begins over a `ReorderHandle`, so the drag survives the row being recycled while auto-scrolling. `useLongPressGesture`'s `shouldBegin(e)` receives the touch location for that.
- `useDragReorder({ index, count, itemHeight, hoverStyle, onReorder })`: a pan for a drag handle. It applies the `hoverStyle` you pass (e.g. `itemDraxViewProps.hoverStyle`) on activation and reports `onReorder(from, to)`; apply it with `List.moveItem`.

## Platform gaps (need `upstream:nitro-ui`)

- No per-edge hit slop.
- On iOS the renderer's `GestureRecognizerDelegate` does not implement `shouldRecognizeSimultaneouslyWith`, so recognizers on one view are exclusive (Android sends every event to every recognizer). Missing as a result: touch-down press feedback together with a pan or long press, long-press-then-pan reordering, and a pan alongside the sheet's native gesture.
- On Android a vertical pan inside a `ScrollView` never begins: the scroll view intercepts the drag before the recognizer's slop check, and the renderer only calls `requestDisallowInterceptTouchEvent` once the pan has begun. `useDragReorder` therefore did not start from a handle inside a scrolling list on the emulator (it works on iOS). Horizontal row swipes, taps, long presses and list scrolling from a row work on both platforms.
