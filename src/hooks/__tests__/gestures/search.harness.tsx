import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import type { TextInputRef } from 'nitro-ui-renderer'
import { Haptics } from '../../../configs/haptics.config'
import { useSearchInputGesture } from '../../gestures'

type Listener = () => void

const createNavigation = (focused: boolean) => {
	const listeners = new Set<Listener>()
	const tabs = {
		addListener: (_event: string, listener: Listener) => {
			listeners.add(listener)
			return () => listeners.delete(listener)
		},
	}
	return {
		listeners,
		press: () => listeners.forEach((listener) => listener()),
		navigation: {
			isFocused: () => focused,
			getParent: () => tabs,
		},
	}
}

const createInput = () => {
	const state = { focusCalls: 0 }
	const ref = {
		current: {
			focus: () => {
				state.focusCalls += 1
				return true
			},
		} as unknown as TextInputRef,
	}
	return { state, ref }
}

function Probe({
	navigation,
	inputRef,
}: {
	navigation: ReturnType<typeof createNavigation>['navigation']
	inputRef: ReturnType<typeof createInput>['ref']
}) {
	useSearchInputGesture({ inputRef, navigation: navigation as never })
	return <View layout={{ width: 1, height: 1 }} />
}

const originalInfo = Haptics.info
let hapticCalls = 0

afterEach(() => {
	Haptics.info = originalInfo
})

const countHaptics = () => {
	hapticCalls = 0
	Haptics.info = (() => {
		hapticCalls += 1
	}) as typeof Haptics.info
}

describe('useSearchInputGesture', () => {
	it('focuses the input when the tab is pressed while the search screen is focused', async () => {
		countHaptics()
		const nav = createNavigation(true)
		const input = createInput()
		await render(<Probe navigation={nav.navigation} inputRef={input.ref} />)
		await waitFor(() => expect(nav.listeners.size).toBe(1))
		nav.press()
		expect(input.state.focusCalls).toBe(1)
		expect(hapticCalls).toBe(1)
	})

	it('ignores tab presses while the search screen is not focused', async () => {
		countHaptics()
		const nav = createNavigation(false)
		const input = createInput()
		await render(<Probe navigation={nav.navigation} inputRef={input.ref} />)
		await waitFor(() => expect(nav.listeners.size).toBe(1))
		nav.press()
		expect(input.state.focusCalls).toBe(0)
		expect(hapticCalls).toBe(0)
	})

	it('removes the listener on unmount', async () => {
		const nav = createNavigation(true)
		const input = createInput()
		const screen = await render(<Probe navigation={nav.navigation} inputRef={input.ref} />)
		await waitFor(() => expect(nav.listeners.size).toBe(1))
		await screen.unmount()
		expect(nav.listeners.size).toBe(0)
	})
})
