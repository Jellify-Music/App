import { beforeEach, describe, expect, it } from 'bun:test'

const { storage } = await import('../../../../constants/storage')
const { useSwipeSettingsStore } = await import('../../../settings/gestures/index')
const { useDeveloperSettingsStore } = await import('../../../settings/developer')

const swipeInitial = useSwipeSettingsStore.getState()
const developerInitial = useDeveloperSettingsStore.getState()

beforeEach(() => {
	useSwipeSettingsStore.setState(swipeInitial, true)
	useDeveloperSettingsStore.setState(developerInitial, true)
	storage.clearAll()
})

describe('swipe settings store', () => {
	it('has the upstream defaults', () => {
		const { left, right } = useSwipeSettingsStore.getState()
		expect(left).toEqual(['ToggleFavorite', 'AddToPlaylist'])
		expect(right).toEqual(['AddToQueue'])
	})

	it('sets left and right actions', () => {
		useSwipeSettingsStore.getState().setLeft(['PlayNext'])
		useSwipeSettingsStore.getState().setRight(['AddToQueue', 'PlayNext'])
		expect(useSwipeSettingsStore.getState().left).toEqual(['PlayNext'])
		expect(useSwipeSettingsStore.getState().right).toEqual(['AddToQueue', 'PlayNext'])
	})

	it('toggles actions off and appends them when on', () => {
		useSwipeSettingsStore.getState().toggleLeft('ToggleFavorite')
		expect(useSwipeSettingsStore.getState().left).toEqual(['AddToPlaylist'])
		useSwipeSettingsStore.getState().toggleLeft('ToggleFavorite')
		expect(useSwipeSettingsStore.getState().left).toEqual(['AddToPlaylist', 'ToggleFavorite'])
		useSwipeSettingsStore.getState().toggleRight('AddToQueue')
		expect(useSwipeSettingsStore.getState().right).toEqual([])
		useSwipeSettingsStore.getState().toggleRight('PlayNext')
		expect(useSwipeSettingsStore.getState().right).toEqual(['PlayNext'])
	})

	it('persists under swipe-settings-storage', () => {
		useSwipeSettingsStore.getState().setRight(['PlayNext'])
		const persisted = JSON.parse(storage.getString('swipe-settings-storage') as string)
		expect(persisted.state.right).toEqual(['PlayNext'])
		expect(persisted.state.left).toEqual(['ToggleFavorite', 'AddToPlaylist'])
	})
})

describe('developer settings store', () => {
	it('has the upstream defaults', () => {
		const state = useDeveloperSettingsStore.getState()
		expect(state.developerOptionsEnabled).toBe(false)
		expect(state.prId).toBe('')
	})

	it('persists under developer-settings-storage', () => {
		useDeveloperSettingsStore.getState().setDeveloperOptionsEnabled(true)
		useDeveloperSettingsStore.getState().setPrId('123')
		const persisted = JSON.parse(storage.getString('developer-settings-storage') as string)
		expect(persisted.state.developerOptionsEnabled).toBe(true)
		expect(persisted.state.prId).toBe('123')
	})
})
