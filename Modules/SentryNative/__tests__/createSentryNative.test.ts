import { describe, expect, it } from 'bun:test'
import { createSentryNative } from '../src/createSentryNative'
import type { SentryNative } from '../src/SentryNative.nitro'

const calls: string[] = []

const native = {
	start: (options: { dsn: string }) => {
		calls.push(`start:${options.dsn}`)
		return true
	},
	close: () => void calls.push('close'),
	isEnabled: () => true,
	fetchContext: async () => '{"release":{"id":"a","version":"1","build":"2"}}',
} as unknown as SentryNative

const sentryNative = createSentryNative(() => native)
const startNativeSentry = sentryNative.start
const closeNativeSentry = sentryNative.close
const fetchNativeScope = sentryNative.fetchScope

const options = {
	dsn: '',
	environment: 'production',
	sendDefaultPii: false,
	enableAutoSessionTracking: false,
	enableCrashHandler: true,
	enableWatchdogTerminationTracking: true,
	attachStacktrace: true,
}

describe('SentryNative', () => {
	it('never reaches the native SDK with an empty or blank DSN', () => {
		expect(startNativeSentry({ ...options, dsn: '' })).toBe(false)
		expect(startNativeSentry({ ...options, dsn: '  \n' })).toBe(false)
		expect(calls).toEqual([])
	})

	it('trims the DSN before starting', () => {
		expect(startNativeSentry({ ...options, dsn: ' https://k@h.invalid/1 ' })).toBe(true)
		expect(calls).toEqual(['start:https://k@h.invalid/1'])
	})

	it('closes and parses the native scope', async () => {
		closeNativeSentry()
		expect(calls.at(-1)).toBe('close')
		expect(await fetchNativeScope()).toEqual({ release: { id: 'a', version: '1', build: '2' } })
	})
})
