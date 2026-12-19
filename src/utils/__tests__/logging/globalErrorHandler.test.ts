import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import {
	errorUtils,
	guard,
	guarded,
	installGlobalErrorHandler,
} from '../../logging/globalErrorHandler'

type Task = () => unknown

const fakeScheduler = () => {
	const queued: Task[] = []
	const schedule = (callback: Task, ..._args: unknown[]) => {
		queued.push(callback)
		return queued.length
	}
	const target = {
		setTimeout: schedule,
		setInterval: schedule,
		requestAnimationFrame: schedule,
		queueMicrotask: schedule,
		ErrorUtils: undefined as typeof errorUtils | undefined,
	}
	return { target, queued }
}

let clock = 1_000_000

beforeEach(() => {
	clock += 2000
	spyOn(Date, 'now').mockImplementation(() => clock)
})

describe('global error handler', () => {
	it('reports errors thrown from timers, animation frames and microtasks to the global handler', () => {
		const { target, queued } = fakeScheduler()
		const handler = mock()
		errorUtils.setGlobalHandler(handler)
		installGlobalErrorHandler(target)

		const error = new Error('boom')
		const thrower = () => {
			throw error
		}
		target.setTimeout(thrower, 10)
		target.setInterval(thrower, 10)
		target.requestAnimationFrame(thrower)
		target.queueMicrotask(thrower)
		for (const task of queued) expect(task).not.toThrow()

		expect(handler).toHaveBeenCalledTimes(4)
		expect(handler.mock.calls[0]).toEqual([error, false])
	})

	it('passes arguments through and keeps the return value', () => {
		const { target, queued } = fakeScheduler()
		installGlobalErrorHandler(target)
		const received = mock()
		target.setTimeout(received, 5, 'a', 'b')
		queued[0]?.()
		expect(received).toHaveBeenCalledTimes(1)
		expect(guard(() => 3)()).toBe(3)
	})

	it('leaves an existing ErrorUtils alone', () => {
		const { target } = fakeScheduler()
		const existing = { ...errorUtils }
		target.ErrorUtils = existing
		const original = target.setTimeout
		installGlobalErrorHandler(target)
		expect(target.ErrorUtils).toBe(existing)
		expect(target.setTimeout).toBe(original)
	})

	it('installs the ErrorUtils that Sentry chains onto', () => {
		const { target } = fakeScheduler()
		installGlobalErrorHandler(target)
		expect(target.ErrorUtils).toBe(errorUtils)
		const handler = mock()
		errorUtils.setGlobalHandler(handler)
		expect(errorUtils.getGlobalHandler()).toBe(handler)
	})

	it('reports errors thrown by a callback assigned to a guarded recognizer', () => {
		class Recognizer {
			stored: unknown
			get onTap() {
				return this.stored
			}
			set onTap(callback: unknown) {
				this.stored = callback
			}
		}
		const handler = mock()
		errorUtils.setGlobalHandler(handler)
		const recognizer = guarded(new Recognizer())
		const error = new Error('tap')
		recognizer.onTap = () => {
			throw error
		}
		expect(() => (recognizer.onTap as () => void)()).not.toThrow()
		expect(handler).toHaveBeenCalledWith(error, false)
	})

	it('limits the reports of an error thrown in a hot loop', () => {
		const handler = mock()
		errorUtils.setGlobalHandler(handler)
		for (let i = 0; i < 50; i++) errorUtils.reportError(new Error('loop'))
		expect(handler.mock.calls.length).toBeLessThanOrEqual(5)
	})

	it('returns false from a guarded shouldBegin that throws', () => {
		errorUtils.setGlobalHandler(mock())
		class Recognizer {
			stored: unknown
			get gestureRecognizerShouldBegin() {
				return this.stored
			}
			set gestureRecognizerShouldBegin(callback: unknown) {
				this.stored = callback
			}
		}
		const recognizer = guarded(new Recognizer())
		recognizer.gestureRecognizerShouldBegin = () => {
			throw new Error('shouldBegin')
		}
		expect((recognizer.gestureRecognizerShouldBegin as () => unknown)()).toBe(false)
	})
})
