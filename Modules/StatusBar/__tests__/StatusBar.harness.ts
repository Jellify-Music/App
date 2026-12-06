import { Appearance, type ColorSchemeName } from 'nitro-ui-renderer'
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

	it('keeps the requested style while a modal is open', async () => {
		StatusBar.setBarStyle('dark-content')
		StatusBar.setModalOpen(true)
		expect(StatusBar.getBarStyle()).toBe(appliesStyles ? 'dark-content' : 'default')
		StatusBar.setModalOpen(false)
		expect(StatusBar.getBarStyle()).toBe(appliesStyles ? 'dark-content' : 'default')
	})

	it('counts overlapping modals', async () => {
		const base = StatusBar.getModalCount()
		StatusBar.setModalOpen(true)
		StatusBar.setModalOpen(true)
		expect(StatusBar.getModalCount()).toBe(base + 2)
		StatusBar.setModalOpen(false)
		expect(StatusBar.getModalCount()).toBe(base + 1)
		StatusBar.setModalOpen(false)
		expect(StatusBar.getModalCount()).toBe(base)
	})

	it('does not count below zero', async () => {
		const base = StatusBar.getModalCount()
		for (let i = 0; i < base + 2; i++) StatusBar.setModalOpen(false)
		expect(StatusBar.getModalCount()).toBe(0)
		StatusBar.setModalOpen(true)
		expect(StatusBar.getModalCount()).toBe(1)
		StatusBar.setModalOpen(false)
		for (let i = 0; i < base; i++) StatusBar.setModalOpen(true)
	})
})

describe('Appearance', () => {
	it('reports the delivered scheme when the system scheme changes', async () => {
		const delivered: { value: ColorSchemeName; read: ColorSchemeName }[] = []
		const subscription = Appearance.addOnColorSchemeChangedListener((value) => {
			delivered.push({ value, read: Appearance.getColorScheme() })
		})
		await new Promise((resolve) => setTimeout(resolve, 14000))
		subscription.remove()
		for (const { value, read } of delivered) expect(read).toBe(value)
		expect(Appearance.getColorScheme()).toBe(
			delivered.at(-1)?.value ?? Appearance.getColorScheme(),
		)
	}, 20000)
})
