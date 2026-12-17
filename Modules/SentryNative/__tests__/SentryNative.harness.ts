import { describe, expect, it } from 'nitro-ui-harness'
import { Timers } from 'nitro-ui-core'
import {
	closeNativeSentry,
	fetchNativeScope,
	isNativeSentryEnabled,
	isNativeSessionTrackingEnabled,
	startNativeSentry,
} from 'app-sentrynative'

const options = {
	dsn: '',
	environment: 'production',
	sendDefaultPii: false,
	enableAutoSessionTracking: false,
	enableCrashHandler: true,
	enableWatchdogTerminationTracking: true,
	attachStacktrace: true,
}

const unreachableDsn = 'http://public@127.0.0.1:9/1'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('SentryNative', () => {
	it('does not start the native SDK without a DSN', () => {
		expect(startNativeSentry(options)).toBe(false)
		expect(isNativeSentryEnabled()).toBe(false)
	})

	it('closes without a started SDK', () => {
		closeNativeSentry()
		expect(isNativeSentryEnabled()).toBe(false)
	})

	it('has no native scope while the SDK is not started', async () => {
		expect(await fetchNativeScope()).toBeUndefined()
	})

	it('starts with the RNSentry options and serves the scope without breadcrumbs', async () => {
		try {
			expect(startNativeSentry({ ...options, dsn: unreachableDsn })).toBe(true)
			expect(isNativeSentryEnabled()).toBe(true)
			const scope = await fetchNativeScope()
			expect(typeof scope?.release?.id).toBe('string')
			expect(scope?.contexts?.app).toBeDefined()
			expect(scope && 'breadcrumbs' in scope).toBe(false)
		} finally {
			closeNativeSentry()
		}
		expect(isNativeSentryEnabled()).toBe(false)
	})

	it('starts again with the JS options when the SDK is already running', () => {
		try {
			startNativeSentry({ ...options, dsn: unreachableDsn, enableAutoSessionTracking: true })
			expect(isNativeSessionTrackingEnabled()).toBe(true)
			expect(startNativeSentry({ ...options, dsn: unreachableDsn })).toBe(true)
			expect(isNativeSentryEnabled()).toBe(true)
			expect(isNativeSessionTrackingEnabled()).toBe(false)
		} finally {
			closeNativeSentry()
		}
		expect(isNativeSessionTrackingEnabled()).toBe(false)
	})

	it('keeps running after a JS error thrown from a native timer callback', async () => {
		const timers = new Timers()
		let ran = false
		try {
			timers.setTimeout(() => {
				ran = true
				throw new Error('uncaught in a native timer')
			}, 0)
			await wait(300)
		} finally {
			timers.dispose()
		}
		expect(ran).toBe(true)
	})
})
