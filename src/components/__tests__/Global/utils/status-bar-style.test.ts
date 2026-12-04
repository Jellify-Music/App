import { describe, expect, it } from 'bun:test'
import { statusBarStyleFor } from '../../../Global/utils/status-bar-style'

describe('statusBarStyleFor', () => {
	it('uses dark content in light mode', () => {
		expect(statusBarStyleFor(true, undefined)).toBe('dark-content')
		expect(statusBarStyleFor(true, false)).toBe('dark-content')
		expect(statusBarStyleFor(true, true)).toBe('dark-content')
	})

	it('uses light content in dark mode', () => {
		expect(statusBarStyleFor(false, undefined)).toBe('light-content')
		expect(statusBarStyleFor(false, false)).toBe('light-content')
	})

	it('keeps dark content in dark mode when colours are inverted', () => {
		expect(statusBarStyleFor(false, true)).toBe('dark-content')
	})
})
