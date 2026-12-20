import {
	GestureRecognizerState,
	processColor,
	Text,
	View,
	type LongPressGestureRecognizer,
	type TapGestureRecognizer,
	type ViewRef,
} from 'nitro-ui-renderer'
import { Text as StyledText, UnistylesRuntime, View as StyledView } from 'unistyles'
import { Surface } from 'dorisha/material'
import { Fragment } from 'react'
import jsxRuntime from 'react/jsx-runtime'
import JText from '../../components/Global/components/text'
import { themes, type ThemeKey, type ThemeName } from '../../theme/resolve'

/** NitroUI's views, Unistyles' and the host types the Unistyles bundler plugin compiles them to. */
const viewTypes = new Set<unknown>([
	View,
	// Glass buttons draw in a Surface, which passes its ref on to the glass view
	Surface,
	Text,
	StyledView,
	StyledText,
	'UnistylesView',
	'UnistylesText',
])

type RefCallback = (view: ViewRef | null) => unknown

type PressHandler = (
	event: { state: GestureRecognizerState; numberOfTouches: number },
	view: unknown,
) => void
type Recognizer = { onLongPress: PressHandler }
type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const recorded = new Map<Recognizer, string>()
const groups = new Map<Recognizer, unknown[]>()
const recordedIDs = new Map<string, Recognizer>()
const recordedIcons = new Map<string, Recognizer>()
const texts = new Set<string>()
const textProps = new Map<string, Record<string, unknown>>()
const testIDs = new Set<string>()
/** Presses of native tab bar buttons by their `tabBarButtonTestID`, see `recordTabs`. */
const tabPresses = new Map<string, () => void>()
/** The listener each tab bar handed to `addOnTabPressListener`, which its native buttons call. */
const tabPressListeners = new WeakMap<object, (index: number) => void>()
const typeProps = new Map<unknown, Record<string, unknown>[]>()
const viewProps: Record<string, unknown>[] = []
const views = new Map<string, ViewRef>()
const viewsOfProps = new Map<object, ViewRef>()
const textViews = new Map<string, ViewRef>()

const pressView = {
	animateSpring: (_duration: number, _damping: number, changes: () => void) => {
		changes()
		return { startAnimation: () => {}, stopAnimation: () => {} }
	},
	setScale: () => {},
	opacity: 1,
}

function textOf(node: unknown): string {
	if (typeof node === 'string' || typeof node === 'number') return String(node)
	if (Array.isArray(node)) return node.map(textOf).join('')
	const props = (node as { props?: { children?: unknown } } | null)?.props
	return props ? textOf(props.children) : ''
}

function record(args: unknown[]) {
	// A Fragment wrapping a string renders after the element that carries the text's props, and
	// its only prop is its children.
	if (args[0] === Fragment) return
	const props = args[1] as
		| {
				gestureRecognizers?: Recognizer[]
				children?: unknown
				accessibilityLabel?: string
				testID?: string
				text?: unknown
				uni?: { input?: { text?: Record<string, unknown> } }
		  }
		| undefined
	if (typeof props?.children === 'string') {
		texts.add(props.children)
		textProps.set(props.children, props)
	} else if (typeof props?.text === 'string') {
		// The Unistyles bundler plugin compiles `<Text>` to a host element whose children are its
		// `text` prop and whose typography props (`ellipsizeMode`, `lineHeight`...) are in its frame.
		texts.add(props.text)
		textProps.set(props.text, { ...props.uni?.input?.text, ...props })
	}
	if (props?.testID) testIDs.add(props.testID)
	if (props && 'searchTabIndex' in props) recordTabs(props as unknown as TabsProps)
	if (props) {
		const rendered = typeProps.get(args[0])
		if (rendered) rendered.push(props)
		else typeProps.set(args[0], [props])
		if (viewTypes.has(args[0])) viewProps.push(props)
	}
	const recognizer = props?.gestureRecognizers?.[0]
	if (!recognizer) return
	// An icon-only pressable goes by its accessibility label
	recorded.set(recognizer, textOf(props?.children) || (props.accessibilityLabel ?? ''))
	groups.set(recognizer, props.gestureRecognizers!)
	if (props?.testID) recordedIDs.set(props.testID, recognizer)
	const glyph = (props?.children as { props?: { name?: unknown } } | undefined)?.props?.name
	if (typeof glyph === 'string') recordedIcons.set(glyph, recognizer)
}

type TabsProps = {
	tabs: { addOnTabPressListener: (listener: (index: number) => void) => unknown }
	children?: unknown
}

/**
 * A native tab bar (Android's, and iOS's) has no JS pressable: its buttons call the listener the
 * tab navigator registers with `addOnTabPressListener` in a layout effect, with the tab's index.
 * Each tab bar is recorded here when it first renders, before that effect, so the listener can be
 * kept and `pressTestID` can call it the way a tap on the button with that `tabBarButtonTestID` does.
 */
function recordTabs(props: TabsProps) {
	const { tabs } = props
	if (!tabPressListeners.has(tabs)) {
		const add = tabs.addOnTabPressListener.bind(tabs)
		tabPressListeners.set(tabs, () => {})
		Object.defineProperty(tabs, 'addOnTabPressListener', {
			configurable: true,
			value: (listener: (index: number) => void) => {
				tabPressListeners.set(tabs, listener)
				return add(listener)
			},
		})
	}
	const [screens] = props.children as [{ props?: { tabBarButtonTestID?: string } }[]]
	screens.forEach((screen, index) => {
		const testID = screen?.props?.tabBarButtonTestID
		if (testID) tabPresses.set(testID, () => tabPressListeners.get(tabs)!(index))
	})
}

function clearRecorded() {
	recorded.clear()
	groups.clear()
	recordedIDs.clear()
	recordedIcons.clear()
	texts.clear()
	textProps.clear()
	testIDs.clear()
	tabPresses.clear()
	typeProps.clear()
	viewProps.length = 0
}

function withViewRef(args: unknown[]) {
	const props = args[1] as { testID?: string; ref?: unknown; children?: unknown } | undefined
	if (args[0] === JText && typeof props?.children === 'string' && !props.ref) {
		const text = props.children
		const ref = (view: ViewRef | null) => {
			if (view) textViews.set(text, view)
		}
		return [args[0], { ...props, ref }, ...args.slice(2)]
	}
	if (!viewTypes.has(args[0]) || !props) return args
	const compiled = typeof args[0] === 'string'
	if (props.ref && !compiled) return args
	const own = compiled
		? (props.ref as RefCallback | { current: ViewRef | null } | undefined)
		: undefined
	const testID = props.testID
	const ref = (view: ViewRef | null) => {
		if (view) {
			viewsOfProps.set(props, view)
			if (testID) views.set(testID, view)
		}
		if (typeof own === 'function') return own(view)
		if (own) own.current = view
	}
	return [args[0], { ...props, ref }, ...args.slice(2)]
}

/**
 * The harness has no view queries, so presses are found through the elements React creates:
 * every element with a gesture recognizer is recorded with its text. Tracked in #245.
 */
export function recordPresses() {
	clearRecorded()
	views.clear()
	viewsOfProps.clear()
	textViews.clear()
	for (const name of ['jsx', 'jsxs'] as const) {
		runtime[name] = (...args: unknown[]) => {
			record(args)
			return originals[name](...withViewRef(args))
		}
	}
}

export function stopRecordingPresses() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	clearRecorded()
	views.clear()
	viewsOfProps.clear()
	textViews.clear()
}

/** Forgets recorded elements, so a press can only target elements rendered afterwards. */
export function resetPresses() {
	clearRecorded()
}

export function hasPress(text: string) {
	return [...recorded.values()].includes(text)
}

/** Whether an element with this text has rendered since the last reset. */
export function hasText(text: string) {
	return texts.has(text)
}

/** Props of the last element rendered with this text since the last reset. */
export function propsOfText(text: string) {
	return textProps.get(text)
}

/** Props of every element of this component type rendered since the last reset, in render order. */
export function propsOfType(type: unknown) {
	return typeProps.get(type) ?? []
}

/** The mounted `View` with this testID. */
export function viewOfTestID(testID: string) {
	return views.get(testID)
}

/** The mounted `View` rendered with these props (from {@linkcode propsOfType}). */
export function viewOfProps(props: object) {
	return viewsOfProps.get(props)
}

/** The mounted `JText` showing this text. */
export function viewOfText(text: string) {
	return textViews.get(text)
}

/** Whether an element with this testID has rendered since the last reset. */
export function hasTestID(testID: string) {
	return testIDs.has(testID)
}

export function press(text: string, occurrence = 0) {
	const matches = [...recorded].filter(([, label]) => label === text)
	const target = matches[occurrence]
	if (!target) throw new Error(`No pressable ${occurrence} with text ${text}`)
	const handler = target[0].onLongPress
	handler({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, pressView)
	handler({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, pressView)
}

export function pressTestID(testID: string) {
	const recognizer = recordedIDs.get(testID)
	const tabPress = tabPresses.get(testID)
	if (!recognizer && tabPress) {
		tabPress()
		return
	}
	if (!recognizer) throw new Error(`No pressable with testID ${testID}`)
	const tap = recognizer as unknown as Partial<TapGestureRecognizer>
	if (tap.onTap) {
		tap.onTap(tap as TapGestureRecognizer, pressView as unknown as ViewRef)
		return
	}
	recognizer.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, pressView)
	recognizer.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, pressView)
}

/** The recognizer last recorded for an element with this testID. */
export function recognizerOfTestID(testID: string) {
	const recognizer = recordedIDs.get(testID)
	if (!recognizer) throw new Error(`No pressable with testID ${testID}`)
	return recognizer
}

/** The recognizer last recorded for a pressable `Icon` with this glyph name. */
export function recognizerOfIcon(name: string) {
	const recognizer = recordedIcons.get(name)
	if (!recognizer) throw new Error(`No pressable icon ${name}`)
	return recognizer
}

/**
 * Presses nested pressables with one touch the way Android delivers it: every enclosing view's
 * recognizer sees the touch, outermost first.
 */
export function pressNested(...recognizers: Recognizer[]) {
	for (const r of recognizers)
		r.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, pressView)
	for (const r of recognizers)
		r.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, pressView)
}

/** A stand-in for a pressed view that keeps the opacity and scale a press animates it to. */
export function pressedView() {
	const view = {
		...pressView,
		scale: 1,
		setScale: (value: number) => {
			view.scale = value
		},
	}
	return view
}

/**
 * Holds nested pressables with one touch the way Android delivers it, outermost first, and
 * returns each one's opacity and scale while the finger is down.
 */
export async function holdNested(holdMs: number, ...recognizers: Recognizer[]) {
	const views = recognizers.map(pressedView)
	recognizers.forEach((r, i) =>
		r.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, views[i]),
	)
	await new Promise((resolve) => setTimeout(resolve, holdMs))
	const held = views.map(({ opacity, scale }) => ({ opacity, scale }))
	recognizers.forEach((r, i) =>
		r.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, views[i]),
	)
	return held
}

/** The recognizers recorded for elements with the given text, in render order. */
export function recognizersOf(text: string) {
	return [...recorded]
		.filter(([, label]) => label === text)
		.map(([recognizer]) => recognizer as unknown as LongPressGestureRecognizer)
}

/** The recognizer recorded for an element with the given text, to drive its callbacks directly. */
export function recognizerOf(text: string, occurrence = 0) {
	const target = recognizersOf(text)[occurrence]
	if (!target) throw new Error(`No recognizer ${occurrence} with text ${text}`)
	return target
}

export async function longPress(text: string, occurrence = 0, holdMs = 700) {
	const handler = recognizerOf(text, occurrence).onLongPress as unknown as PressHandler
	handler({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, pressView)
	await new Promise((resolve) => setTimeout(resolve, holdMs))
	handler({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, pressView)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Holds a finger on the first recorded element with a press recognizer and releases it. The press
 * recognizer reports the touch from the start; its owner times a long press itself, so a hold
 * past the long-press delay fires `onLongPress` and a shorter one fires `onPress` on release.
 */
export async function hold(view: ViewRef, holdMs: number) {
	const group = [...groups.values()].find((recognizers) =>
		recognizers.some((r) => (r as Partial<LongPressGestureRecognizer>).onLongPress),
	) as Partial<LongPressGestureRecognizer>[] | undefined
	if (!group) throw new Error('No recorded element with a press recognizer')
	for (const r of group)
		Object.defineProperty(r, 'location', { value: () => ({ x: 1, y: 1 }), configurable: true })
	const presses = group.filter((r) => r.onLongPress)
	const began = presses.filter(
		(r) => r.gestureRecognizerShouldBegin?.(r as never, view) !== false,
	)
	for (const r of began)
		r.onLongPress!({ state: GestureRecognizerState.Began, numberOfTouches: 1 } as never, view)
	await wait(holdMs)
	for (const r of began)
		r.onLongPress!({ state: GestureRecognizerState.Ended, numberOfTouches: 1 } as never, view)
}

/** Every mounted view recorded since the last reset. */
export function mountedViews(): ViewRef[] {
	return [...new Set(viewsOfProps.values())]
}

/** The active theme's colour for this key, as NitroUI stores it on a view. */
export function themeColor(key: ThemeKey): number {
	return processColor(themes[UnistylesRuntime.themeName as ThemeName][key])
}

/** Mounted views whose background, or visible border, is the active theme's colour for this key. */
export function viewsColored(property: 'backgroundColor' | 'borderColor', key: ThemeKey) {
	const color = themeColor(key)
	return mountedViews().filter(
		(view) =>
			view[property] === color &&
			(property === 'backgroundColor' || (view.borderWidth ?? 0) > 0),
	)
}

/** Props of every NitroUI or Unistyles view rendered since the last reset, in render order. */
export function propsOfViews() {
	return viewProps
}
