# Animations

Jellify's animations, on top of NitroUI's native `view.animate()`. The prop names follow [Framer Motion](https://motion.dev/docs/react). Nothing here is application specific..

```tsx
import { Animated, fadeIn } from 'app-animations'

;<Animated.View {...fadeIn}>
	<JText>Hello</JText>
</Animated.View>
```

## Which one do I need?

| I want to…                                                 | Use                           |
| ---------------------------------------------------------- | ----------------------------- |
| Fade or slide something in when it mounts                  | `Animated.View` with a preset |
| Animate a view when state or props change                  | `Animated.View`               |
| Do that to a component that isn't a `View`, like `Icon`    | `useAnimation`                |
| Animate a view from an event handler, without a render     | `useAnimationControls`        |
| Move several views together, or follow a finger            | `Animated.Value`              |
| Run some code when an `Animated.Value` moves               | `useAnimatedValueEvent`       |
| Chase a target that changes every frame, keeping its speed | `VelocitySpring`              |

## `Animated.View`

A `View` with three more props. It animates to `animate` when it mounts, and again whenever a value in it changes.

```tsx
<Animated.View
	initial={{ opacity: 0, scale: 0.8 }}
	animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
	transition={transitions.bouncy}>
```

- `initial`: what it starts from. Without it, the view mounts as `animate`, with no entrance.
- `animate`: what it should look like. It takes the [styles that can animate](#styles).
- `transition`: how it gets there. Defaults to `transitions.fade`.

To replay the entrance when the content changes, give the view a `key`, such as the track's ID.

`style`, `layout`, `ref` and the rest work as on a `View`. Don't set the same style in both `style` and `animate`: a render could overwrite the animation.

### Styles

`opacity`, `translateX`, `translateY`, `scale`, `cornerRadius` and `background`, named as in NitroUI's `style` prop. Styles you leave out stay as they are.

### Presets

| Preset            | Entrance                         |
| ----------------- | -------------------------------- |
| `fadeIn`          | Fades in                         |
| `fadeInFromBelow` | Fades in while moving up 25 pt   |
| `fadeInFromAbove` | Fades in while moving down 25 pt |

Override part of one by putting the prop after it: `<Animated.View {...fadeIn} transition={transitions.quick}>`.

### `useAnimation`

Takes the same three props and returns a ref, for components other than `View`:

```tsx
const ref = useAnimation({ animate: { scale: selected ? 1.2 : 1 }, transition: transitions.bouncy })

return <Icon ref={ref} name='heart' />
```

## `useAnimationControls`

For animating from an event handler. It takes the starting style.

```tsx
const feedback = useAnimationControls({ opacity: 1 })

const onPressIn = () => feedback.animateTo({ opacity: 0.6 }, transitions.quick)
const onPressOut = () => feedback.animateTo({ opacity: 1 }, transitions.quick)

return <View ref={feedback.ref}>…</View>
```

- `animateTo(style, transition?)` animates. Styles you leave out stay as they are, and going to the current style does nothing.
- `set(style)` jumps.
- `view` is the attached view, or `null`.

## `Animated.Value`

One number that any number of views show, each in its own way. They move in a single native animation, so they can't drift apart. Swipeable rows, tabs, the slider and lyrics use it.

```tsx
const x = useAnimatedValue(0)
const slide = useAnimatedStyle(x, (x) => ({ translateX: x }))
const fade = useAnimatedStyle(x, (x) => ({ opacity: Math.min(x / 100, 1) }))

const onDrag = (translation: number) => x.set(translation)
const onRelease = () => x.animateTo(0, transitions.spring)

return (
	<>
		<Animated.View style={[{ background: 'red' }, fade]} />
		<Animated.View style={slide}>…</Animated.View>
	</>
)
```

- `set(value)` jumps, and `animateTo(value, transition?)` animates (`transitions.ease` by default). Either one interrupts a running animation where it is.
- `value` is the **target** while it animates, not what's on screen.
- `useAnimatedStyle(value, style)` returns a style for `Animated.View`, on its own or in an array with fixed styles. A plain `View` can't show it.
- The function also gets the view, for styles that depend on its size: `(page, view) => ({ translateX: -page * view.getFrame().width })`.
- The function runs once per move, with the target, and the native animation goes straight from the old style to the new one. It isn't run for the values in between, unlike Reanimated's.

`useAnimatedValueEvent(value, listener)` calls `listener(target, seconds)` once per move, with `seconds` at 0 for a jump. Use it to update state, or to start an animation of a different length:

```tsx
useAnimatedValueEvent(x, (target, seconds) => {
	if (target === 0) label.animateTo({ opacity: 1 }, { duration: seconds })
})
```

## Transitions

| Name                 | Feel                                   |
| -------------------- | -------------------------------------- |
| `transitions.ease`   | 0.3 s, ease in and out                 |
| `transitions.fade`   | 0.3 s, ease in                         |
| `transitions.spring` | About half a second, no overshoot      |
| `transitions.quick`  | A short spring with a slight overshoot |
| `transitions.bouncy` | A spring with a clear overshoot        |

Or write your own. Durations are in **seconds**:

```tsx
{ duration: 0.2, curve: AnimationCurve.EaseOut }
{ duration: 0.4, dampingRatio: 0.6 } // a spring; 1 doesn't overshoot, lower bounces more
{ duration: 0.3, bezier: [0.33, 0.67, 0.67, 1] }
```

`animate(view, transition, changes)` runs one directly on a view, and is what everything above is built on.

## Reduced motion

`Animated.View`, `useAnimation` and `useAnimationControls` jump to the end when the system's reduced motion setting is on, so components don't check it themselves.

`Animated.Value`, `VelocitySpring` and `animate()` always animate, because they mostly show where something is, like a drag or playback progress. Check `useReducedMotion` where one is only decoration.

## Limits

- **No exit animations.** NitroUI removes a view at once ([margelo/nitro-ui#1047](https://github.com/margelo/nitro-ui/issues/1047)). To animate something out, keep it mounted until it's done, as `favorite-icon.tsx` does.
- **Nothing tells you when an animation ends.** Use a timer with the transition's `duration`.
- **Layout can't be animated**, so there's no `useAnimatedLayout` yet: NitroUI applies layout changes in a single frame ([margelo/nitro-ui#1047](https://github.com/margelo/nitro-ui/issues/1047)). `translateX`, `translateY` and `scale` only change how a view is drawn; its neighbours don't move.
- **Text colour can't be animated.** Set it in a `useAnimatedValueEvent`, as the lyrics do.
- **On iOS, don't combine translation, rotation and scale in one animation**: it can snap to the end.

## Other exports

- `interpolateColor(value, stops, colors)` mixes colours that came from `processColor`.
- `VelocitySpring` steps in JS every frame, so prefer a native animation unless the target keeps changing.
- `TickerController` is the timing behind `Ticker` in `src/components/Global/components/ticker.tsx`.

## Working on it

The module is TypeScript only. Don't add a `nitro.json`: without one the native build doesn't see the module, so changes ship in OTA updates.

Unit tests are in `__tests__` and run with `bun run test`. The device test is `src/components/__tests__/Global/components/animated-view.harness.tsx`.
