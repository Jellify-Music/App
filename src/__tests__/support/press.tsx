import { GestureRecognizerState, type LongPressGestureRecognizer } from 'nitro-ui-renderer'
import jsxRuntime from 'react/jsx-runtime'

type PressHandler = (event: { state: GestureRecognizerState }, view: unknown) => void
type Recognizer = { onLongPress: PressHandler }
type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const recorded = new Map<Recognizer, string>()
const recordedIDs = new Map<string, Recognizer>()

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
	const props = args[1] as
		{ gestureRecognizers?: Recognizer[]; children?: unknown; testID?: string } | undefined
	const recognizer = props?.gestureRecognizers?.[0]
	if (!recognizer) return
	recorded.set(recognizer, textOf(props?.children))
	if (props?.testID) recordedIDs.set(props.testID, recognizer)
}

/**
 * The harness has no view queries, so presses are found through the elements React creates:
 * every element with a gesture recognizer is recorded with its text. Tracked in #245.
 */
export function recordPresses() {
	recorded.clear()
	for (const name of ['jsx', 'jsxs'] as const) {
		runtime[name] = (...args: unknown[]) => {
			record(args)
			return originals[name](...args)
		}
	}
}

export function stopRecordingPresses() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	recorded.clear()
	recordedIDs.clear()
}

/** Forgets recorded elements, so a press can only target elements rendered afterwards. */
export function resetPresses() {
	recorded.clear()
	recordedIDs.clear()
}

export function hasPress(text: string) {
	return [...recorded.values()].includes(text)
}

export function press(text: string, occurrence = 0) {
	const matches = [...recorded].filter(([, label]) => label === text)
	const target = matches[occurrence]
	if (!target) throw new Error(`No pressable ${occurrence} with text ${text}`)
	const handler = target[0].onLongPress
	handler({ state: GestureRecognizerState.Began }, pressView)
	handler({ state: GestureRecognizerState.Ended }, pressView)
}

export function hasTestID(testID: string) {
	return recordedIDs.has(testID)
}

export function pressTestID(testID: string) {
	const recognizer = recordedIDs.get(testID)
	if (!recognizer) throw new Error(`No pressable with testID ${testID}`)
	recognizer.onLongPress({ state: GestureRecognizerState.Began }, pressView)
	recognizer.onLongPress({ state: GestureRecognizerState.Ended }, pressView)
}

/** The recognizer recorded for an element with the given text, to drive its callbacks directly. */
export function recognizerOf(text: string, occurrence = 0) {
	const target = [...recorded].filter(([, label]) => label === text)[occurrence]
	if (!target) throw new Error(`No recognizer ${occurrence} with text ${text}`)
	return target[0] as unknown as LongPressGestureRecognizer
}

export async function longPress(text: string, occurrence = 0, holdMs = 700) {
	const handler = recognizerOf(text, occurrence).onLongPress as unknown as PressHandler
	handler({ state: GestureRecognizerState.Began }, pressView)
	await new Promise((resolve) => setTimeout(resolve, holdMs))
	handler({ state: GestureRecognizerState.Ended }, pressView)
}
