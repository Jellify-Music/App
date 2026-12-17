export type GlobalErrorHandler = (error: unknown, isFatal?: boolean) => void

export type ErrorUtils = {
	setGlobalHandler: (handler: GlobalErrorHandler) => void
	getGlobalHandler: () => GlobalErrorHandler
	reportError: (error: unknown, isFatal?: boolean) => void
}

type Callback = (...args: never[]) => unknown

type Scheduler = {
	setTimeout: (callback: Callback, ms?: number, ...args: unknown[]) => unknown
	setInterval: (callback: Callback, ms?: number, ...args: unknown[]) => unknown
	requestAnimationFrame: (callback: Callback) => unknown
	queueMicrotask: (callback: Callback) => unknown
	ErrorUtils?: ErrorUtils
}

const defaultHandler: GlobalErrorHandler = (error) => {
	console.error(error)
}

const RATE_WINDOW_MS = 1000
const MAX_REPORTS_PER_WINDOW = 5

let handler = defaultHandler
let windowStart = 0
let reportsInWindow = 0

export const errorUtils: ErrorUtils = {
	setGlobalHandler: (next) => {
		handler = next
	},
	getGlobalHandler: () => handler,
	reportError: (error, isFatal) => {
		const now = Date.now()
		if (now - windowStart >= RATE_WINDOW_MS) {
			windowStart = now
			reportsInWindow = 0
		}
		if (++reportsInWindow > MAX_REPORTS_PER_WINDOW) return
		handler(error, isFatal)
	},
}

export const guard = <Args extends unknown[], Result, Fallback = undefined>(
	callback: (...args: Args) => Result,
	fallback?: Fallback,
): ((...args: Args) => Result | Fallback) => {
	return (...args) => {
		try {
			return callback(...args)
		} catch (error) {
			errorUtils.reportError(error, false)
			return fallback as Fallback
		}
	}
}

const GESTURE_CALLBACKS = ['onTap', 'onLongPress', 'onPan', 'gestureRecognizerShouldBegin']

const accessorOf = (object: object, name: string) => {
	for (let o: object | null = object; o; o = Object.getPrototypeOf(o)) {
		const descriptor = Object.getOwnPropertyDescriptor(o, name)
		if (descriptor) return descriptor
	}
	return undefined
}

/**
 * Reports errors thrown by the callbacks assigned to a new gesture recognizer; NitroUI otherwise drops them
 * on Android and terminates the app on iOS.
 */
export const guarded = <Recognizer extends object>(recognizer: Recognizer): Recognizer => {
	for (const name of GESTURE_CALLBACKS) {
		const accessor = accessorOf(recognizer, name)
		if (!accessor?.get || !accessor.set) continue
		const { get, set } = accessor
		Object.defineProperty(recognizer, name, {
			configurable: true,
			get: () => get.call(recognizer),
			set: (callback: unknown) =>
				set.call(
					recognizer,
					typeof callback === 'function'
						? guard(
								callback as (...args: never[]) => unknown,
								name === 'gestureRecognizerShouldBegin' ? false : undefined,
							)
						: callback,
				),
		})
	}
	return recognizer
}

/**
 * NitroUI has no `ErrorUtils`: an error thrown from a timer, an animation frame or a microtask only reaches a
 * native logger that is silent in release builds. This installs an `ErrorUtils` and reports those errors to it.
 */
export const installGlobalErrorHandler = (
	target: Scheduler = globalThis as unknown as Scheduler,
) => {
	if (target.ErrorUtils) return
	target.ErrorUtils = errorUtils
	const { setTimeout, setInterval, requestAnimationFrame, queueMicrotask } = target
	target.setTimeout = (callback, ms, ...args) =>
		setTimeout(guard(callback as (...a: unknown[]) => unknown), ms, ...args)
	target.setInterval = (callback, ms, ...args) =>
		setInterval(guard(callback as (...a: unknown[]) => unknown), ms, ...args)
	target.requestAnimationFrame = (callback) => requestAnimationFrame(guard(callback))
	target.queueMicrotask = (callback) => queueMicrotask(guard(callback))
}
