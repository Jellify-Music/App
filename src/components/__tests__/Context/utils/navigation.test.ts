import { beforeEach, describe, expect, it, mock } from 'bun:test'

let frames: (() => void)[] = []
globalThis.requestAnimationFrame = (callback) => frames.push(() => callback(0))

const dispatch = mock((_action: unknown) => {})
let rootState: unknown

mock.module('../../../../screens/navigation', () => ({
	default: { isReady: () => true, getRootState: () => rootState, dispatch },
}))

const { default: goToScreenFromContextSheet } = await import('../../../Context/utils/navigation')
const { openContextSheet, default: useContextSheetStore } =
	await import('../../../../stores/context')
const { default: usePlayerStore } = await import('../../../../stores/player')

const tabsState = (activeTab: string) => ({
	routes: [
		{
			name: 'Tabs',
			state: {
				index: 0,
				routes: [{ name: activeTab }],
			},
		},
	],
})

const runFrames = () => {
	const pending = frames
	frames = []
	pending.forEach((run) => run())
}

const params = { artist: { Id: 'a1' } } as never

beforeEach(() => {
	dispatch.mockClear()
	frames = []
	rootState = tabsState('HomeTab')
	openContextSheet({ item: { Id: 'x' } })
	usePlayerStore.getState().setPlayerOpen(true)
})

describe('goToScreenFromContextSheet', () => {
	it('closes the context sheet', () => {
		goToScreenFromContextSheet('Artist', params)
		expect(useContextSheetStore.getState().context).toBeUndefined()
	})

	it('closes the player', () => {
		goToScreenFromContextSheet('Artist', params)
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
	})

	it('jumps to the Library tab from Settings before navigating', () => {
		rootState = tabsState('SettingsTab')
		goToScreenFromContextSheet('Artist', params)
		expect(dispatch).toHaveBeenCalledTimes(1)
		expect((dispatch.mock.calls[0]![0] as { type: string }).type).toBe('JUMP_TO')
		expect((dispatch.mock.calls[0]![0] as { payload: { name: string } }).payload.name).toBe(
			'LibraryTab',
		)
		runFrames()
		expect(dispatch).toHaveBeenCalledTimes(2)
		expect((dispatch.mock.calls[1]![0] as { type: string }).type).toBe('NAVIGATE')
	})

	it('navigates on the next frame from other tabs', () => {
		goToScreenFromContextSheet('Artist', params)
		expect(dispatch).not.toHaveBeenCalled()
		runFrames()
		expect(dispatch).toHaveBeenCalledTimes(1)
		expect((dispatch.mock.calls[0]![0] as { type: string }).type).toBe('NAVIGATE')
	})
})
