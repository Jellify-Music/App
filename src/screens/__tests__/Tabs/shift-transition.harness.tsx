import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import {
	SHIFT_SECONDS,
	resetShiftTransition,
	withShiftTransition,
} from '../../Tabs/shift-transition'

const routeNames = ['HomeTab', 'LibraryTab', 'SearchTab']

function createNavigation(name: string, focused: boolean) {
	const listeners = new Set<() => void>()
	const navigation = {
		focused,
		isFocused: () => navigation.focused,
		addListener: (_event: 'focus', callback: () => void) => {
			listeners.add(callback)
			return () => listeners.delete(callback)
		},
		getState: () => ({ key: 'tabs', routeNames }),
		focus() {
			navigation.focused = true
			listeners.forEach((callback) => callback())
		},
	}
	return { navigation, route: { name } }
}

function createTab(name: string, focused: boolean) {
	const tab = createNavigation(name, focused)
	const views: { inner: ViewRef | null } = { inner: null }
	function Screen() {
		return (
			<View
				ref={(node) => {
					views.inner = node
				}}
			/>
		)
	}
	const Wrapped = withShiftTransition(Screen)
	return { tab, element: <Wrapped {...tab} />, inner: () => views.inner }
}

async function mountTab(name: string, focused: boolean) {
	const { tab, element, inner } = createTab(name, focused)
	await render(element)
	await waitFor(() => expect(inner()).not.toBeNull())
	return { tab, wrapper: inner()!.parent! }
}

beforeEach(resetShiftTransition)
afterEach(resetShiftTransition)

describe('withShiftTransition', () => {
	it('runs a 60 ms transition', () => {
		expect(SHIFT_SECONDS).toBe(0.06)
	})

	it('does not shift on the first focus', async () => {
		const { wrapper } = await mountTab('HomeTab', true)
		expect(wrapper.opacity).toBe(1)
		expect(wrapper.translation.x).toBe(0)
	})

	it('shifts in from the right when moving to a later tab', async () => {
		await mountTab('HomeTab', true)
		const search = await mountTab('SearchTab', false)
		const rest = search.wrapper.getFrameInWindow().x
		search.tab.navigation.focus()
		const offset = await waitFor(
			() => {
				const value = search.wrapper.getFrameInWindow().x - rest
				expect(Math.abs(value)).toBeGreaterThan(5)
				return value
			},
			{ interval: 5 },
		)
		expect(offset).toBeGreaterThan(5)
		expect(offset).toBeLessThanOrEqual(50)
	})

	it('shifts in from the left when moving to an earlier tab', async () => {
		await mountTab('SearchTab', true)
		const library = await mountTab('LibraryTab', false)
		const rest = library.wrapper.getFrameInWindow().x
		library.tab.navigation.focus()
		const offset = await waitFor(
			() => {
				const value = library.wrapper.getFrameInWindow().x - rest
				expect(Math.abs(value)).toBeGreaterThan(5)
				return value
			},
			{ interval: 5 },
		)
		expect(offset).toBeLessThan(-5)
		expect(offset).toBeGreaterThanOrEqual(-50)
	})

	it('settles at full opacity and zero translation', async () => {
		await mountTab('HomeTab', true)
		const library = await mountTab('LibraryTab', false)
		library.tab.navigation.focus()
		await waitFor(() => {
			expect(library.wrapper.opacity).toBe(1)
			expect(library.wrapper.translation.x).toBe(0)
		})
	})
})
