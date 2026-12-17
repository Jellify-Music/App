import { describe, expect, it, mock } from 'bun:test'

const events: { level?: string }[] = []
const sentryCore = await import('@sentry/core')

const client = {
	eventFromException: async () => ({}) as { level?: string },
	captureEvent: (event: { level?: string }) => void events.push(event),
	flush: async () => true,
}

mock.module('@sentry/core', () => ({
	...sentryCore,
	getClient: () => client,
}))

Object.assign(globalThis, { __DEV__: false })

const { useAppSettingsStore } = await import('../../../stores/settings/app')
const { errorHandlersIntegration } = await import('../../logging/errorHandlers')
const { installGlobalErrorHandler } = await import('../../logging/globalErrorHandler')

describe('Sentry with the installed ErrorUtils', () => {
	it('finds ErrorUtils and reports an error thrown in a timer exactly once', async () => {
		useAppSettingsStore.setState({ sendMetrics: true })
		installGlobalErrorHandler()
		errorHandlersIntegration().setupOnce?.()

		setTimeout(() => {
			throw new Error('thrown in a timer')
		}, 0)
		await new Promise((resolve) => setTimeout(resolve, 20))

		expect(events).toHaveLength(1)
		expect(events[0]!.level).toBe('error')
	})
})
