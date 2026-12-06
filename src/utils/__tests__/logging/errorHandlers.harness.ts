import { describe, expect, it } from 'nitro-ui-harness'
import {
	setupErrorUtilsGlobalHandler,
	setupUnhandledRejectionsTracking,
} from '../../logging/errorHandlers'

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 50))

describe('uncaught error reporting', () => {
	it('reports an unhandled promise rejection through the Hermes tracker', async () => {
		const reported: unknown[] = []
		setupUnhandledRejectionsTracking(
			(
				globalThis as {
					HermesInternal?: Parameters<typeof setupUnhandledRejectionsTracking>[0]
				}
			).HermesInternal,
			(_id, error) => void reported.push(error),
		)
		const error = new Error('unhandled rejection from harness')
		void Promise.reject(error)
		for (let i = 0; i < 40 && reported.length === 0; i++) await settle()
		expect(reported).toEqual([error])
	})

	it('hands an uncaught error to the previous handler when nothing is reporting', async () => {
		const forwarded: unknown[] = []
		let installed: ((error: unknown, isFatal?: boolean) => void) | undefined
		setupErrorUtilsGlobalHandler({
			getGlobalHandler: () => (error) => void forwarded.push(error),
			setGlobalHandler: (handler) => {
				installed = handler
			},
		})
		const error = new Error('uncaught error from harness')
		installed!(error, true)
		await settle()
		expect(forwarded).toEqual([error])
	})
})
