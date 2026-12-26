import { describe, expect, it } from 'bun:test'
import { formatServerVersion } from '../../formatting/server-version'

describe('formatServerVersion', () => {
	it('drops the patch component from Jellyfin 12 and later', () => {
		expect(formatServerVersion('12.4.0')).toBe('12.4')
		expect(formatServerVersion('12.0.0')).toBe('12.0')
		expect(formatServerVersion('13.1.0.0')).toBe('13.1')
	})

	it('leaves versions already in X.Y form alone', () => {
		expect(formatServerVersion('12.4')).toBe('12.4')
	})

	it('keeps the full version for releases before Jellyfin 12', () => {
		expect(formatServerVersion('10.11.5')).toBe('10.11.5')
		expect(formatServerVersion('10.10.0')).toBe('10.10.0')
	})

	it('returns versions it cannot parse unchanged', () => {
		expect(formatServerVersion('12.4.0-beta1')).toBe('12.4.0-beta1')
		expect(formatServerVersion('')).toBe('')
	})
})
