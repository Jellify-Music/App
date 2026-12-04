import { afterEach, describe, expect, it } from 'nitro-ui-harness'
import { StatusBar } from '../src'

afterEach(() => {
	StatusBar.setBarStyle('default')
})

describe('StatusBar', () => {
	for (const style of ['light-content', 'dark-content', 'default'] as const) {
		it(`applies ${style}`, async () => {
			StatusBar.setBarStyle(style)
			expect(StatusBar.getBarStyle()).toBe(style)
		})
	}

	it('restores default after a custom style', async () => {
		StatusBar.setBarStyle('dark-content')
		StatusBar.setBarStyle('default')
		expect(StatusBar.getBarStyle()).toBe('default')
	})
})
