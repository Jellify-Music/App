import { beforeEach, describe, expect, it, mock } from 'bun:test'

const captured: { error: unknown; hint: Record<string, unknown> }[] = []
const sentryCore = await import('@sentry/core')

mock.module('@sentry/core', () => ({
	...sentryCore,
	captureException: (error: unknown, hint: Record<string, unknown>) => {
		captured.push({ error, hint })
		return 'id'
	},
}))

Object.assign(globalThis, { __DEV__: false })

const { useAppSettingsStore } = await import('../../../stores/settings/app')
const { handleUnhandledRejection, setupErrorUtilsGlobalHandler, setupUnhandledRejectionsTracking } =
	await import('../../logging/errorHandlers')

beforeEach(() => {
	captured.length = 0
	useAppSettingsStore.setState({ sendMetrics: true })
})

describe('unhandled promise rejections', () => {
	it('captures with the onunhandledrejection mechanism', () => {
		const error = new Error('rejected')
		handleUnhandledRejection(7, error)
		expect(captured).toHaveLength(1)
		expect(captured[0]!.error).toBe(error)
		expect(captured[0]!.hint).toMatchObject({
			data: { id: 7 },
			originalException: error,
			mechanism: { handled: true, type: 'onunhandledrejection' },
		})
		expect(captured[0]!.hint.syntheticException).toBeUndefined()
	})

	it('adds a synthetic exception for non-error rejections', () => {
		handleUnhandledRejection(1, 'plain string')
		expect(captured[0]!.hint.syntheticException).toBeInstanceOf(Error)
	})

	it('captures nothing without Send Analytics consent', () => {
		useAppSettingsStore.setState({ sendMetrics: false })
		handleUnhandledRejection(1, new Error('rejected'))
		expect(captured).toHaveLength(0)
	})

	it('enables the Hermes tracker with allRejections', () => {
		let options: { allRejections: boolean; onUnhandled: unknown } | undefined
		const onUnhandled = () => {}
		setupUnhandledRejectionsTracking(
			{
				hasPromise: () => true,
				enablePromiseRejectionTracker: (value) => {
					options = value
				},
			},
			onUnhandled,
		)
		expect(options?.allRejections).toBe(true)
		expect(options?.onUnhandled).toBe(onUnhandled)
	})

	it('skips the tracker when Hermes has no native promise', () => {
		let enabled = false
		setupUnhandledRejectionsTracking({
			hasPromise: () => false,
			enablePromiseRejectionTracker: () => {
				enabled = true
			},
		})
		setupUnhandledRejectionsTracking(undefined)
		expect(enabled).toBe(false)
	})
})

describe('ErrorUtils global handler', () => {
	it('is skipped when ErrorUtils is missing', () => {
		expect(() => setupErrorUtilsGlobalHandler(undefined)).not.toThrow()
	})

	it('chains to the previous handler when no Sentry client is running', async () => {
		const calls: [unknown, boolean | undefined][] = []
		let installed: ((error: unknown, isFatal?: boolean) => void) | undefined
		setupErrorUtilsGlobalHandler({
			getGlobalHandler: () => (error, isFatal) => void calls.push([error, isFatal]),
			setGlobalHandler: (handler) => {
				installed = handler
			},
		})
		const error = new Error('uncaught')
		installed!(error, true)
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(calls).toEqual([[error, true]])
	})
})
