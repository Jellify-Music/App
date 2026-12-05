import { afterEach, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { StatusBar } from '../src'

let appliesStyles = true

beforeAll(() => {
	StatusBar.setBarStyle('dark-content')
	appliesStyles = StatusBar.getBarStyle() === 'dark-content'
})

afterEach(() => {
	StatusBar.setBarStyle('default')
})

describe('StatusBar', () => {
	for (const style of ['light-content', 'dark-content', 'default'] as const) {
		it(`applies ${style}`, async () => {
			StatusBar.setBarStyle(style)
			expect(StatusBar.getBarStyle()).toBe(appliesStyles ? style : 'default')
		})
	}

	it('restores default after a custom style', async () => {
		StatusBar.setBarStyle('dark-content')
		StatusBar.setBarStyle('default')
		expect(StatusBar.getBarStyle()).toBe('default')
	})
})
