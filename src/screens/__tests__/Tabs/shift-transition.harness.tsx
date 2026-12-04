import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { resetShiftTransition, withShiftTransition } from '../../Tabs/shift-transition'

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

async function mountTab(name: string, focused: boolean) {
	const tab = createNavigation(name, focused)
	let inner: ViewRef | null = null
	const Screen = () => (
		<View
			ref={(node) => {
				inner = node
			}}
		/>
	)
	const Wrapped = withShiftTransition(Screen)
	await render(<Wrapped {...tab} />)
	await waitFor(() => expect(inner).not.toBeNull())
	return { tab, wrapper: inner!.parent! }
}

beforeEach(resetShiftTransition)
afterEach(resetShiftTransition)

describe('withShiftTransition', () => {
	it('does not shift on the first focus', async () => {
		const { wrapper } = await mountTab('HomeTab', true)
		expect(wrapper.opacity).toBe(1)
		expect(wrapper.translation.x).toBe(0)
	})

	it('shifts in from the right when moving to a later tab', async () => {
		const home = await mountTab('HomeTab', true)
		const search = await mountTab('SearchTab', false)
		search.tab.navigation.focus()
		expect(search.wrapper.opacity).toBe(0)
		expect(search.wrapper.translation.x).toBe(50)
		expect(home.wrapper.opacity).toBe(1)
	})

	it('shifts in from the left when moving to an earlier tab', async () => {
		await mountTab('SearchTab', true)
		const library = await mountTab('LibraryTab', false)
		library.tab.navigation.focus()
		expect(library.wrapper.translation.x).toBe(-50)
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
