import { beforeEach, describe, expect, it } from 'bun:test'

const { default: usePlayerEngineStore } = await import('../../player/engine')
const { PlayerEngine } = await import('../../../enums/player-engine')

const initial = usePlayerEngineStore.getState()

beforeEach(() => usePlayerEngineStore.setState(initial, true))

describe('player engine store', () => {
	it('defaults to the nitro player without a cast device', () => {
		const state = usePlayerEngineStore.getState()
		expect(state.playerEngine).toBe(PlayerEngine.NITRO_PLAYER)
		expect(state.currentCastDevice).toBeUndefined()
	})

	it('sets the engine and cast device', () => {
		const { setPlayerEngine, setCurrentCastDevice } = usePlayerEngineStore.getState()
		setPlayerEngine(PlayerEngine.CARPLAY)
		setCurrentCastDevice('Living Room')

		const state = usePlayerEngineStore.getState()
		expect(state.playerEngine).toBe(PlayerEngine.CARPLAY)
		expect(state.currentCastDevice).toBe('Living Room')
	})
})
