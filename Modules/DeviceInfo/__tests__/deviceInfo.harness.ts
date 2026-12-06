import { Platform } from 'nitro-ui-core'
import { describe, expect, it } from 'nitro-ui-harness'
import { getBundleId, getDeviceNameSync, getDisplayScaleSync, getUniqueIdSync } from '../src'

describe('getUniqueIdSync', () => {
	it('returns the same value on every call', () => {
		expect(getUniqueIdSync()).toBe(getUniqueIdSync())
	})

	it('returns a non-empty string', () => {
		expect(typeof getUniqueIdSync()).toBe('string')
		expect(getUniqueIdSync().length).toBeGreaterThan(0)
	})

	it(
		Platform.OS === 'ios' ? 'is an uppercase UUID' : 'is a 16 digit lowercase hex ANDROID_ID',
		() => {
			const pattern =
				Platform.OS === 'ios'
					? /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/
					: /^[0-9a-f]{16}$/
			expect(getUniqueIdSync()).toMatch(pattern)
		},
	)
})

describe('getDeviceNameSync', () => {
	it('returns the same value on every call', () => {
		expect(getDeviceNameSync()).toBe(getDeviceNameSync())
	})

	it('returns a non-empty string', () => {
		expect(typeof getDeviceNameSync()).toBe('string')
		expect(getDeviceNameSync().length).toBeGreaterThan(0)
	})
})

describe('getDisplayScaleSync', () => {
	it('returns a positive scale', () => {
		expect(getDisplayScaleSync()).toBeGreaterThanOrEqual(1)
	})
})

describe('getBundleId', () => {
	it('returns the application id', () => {
		expect(getBundleId()).toBe('com.cosmonautical.jellify.nitro')
	})
})
