import { beforeEach, describe, expect, it } from 'bun:test'
import {
	resetNitroPlayerMock,
	useCastState,
	useIsCasting as nitroUseIsCasting,
} from '../../../../tests/mocks/nitro-ui-player'

const {
	default: usePlayerEngineStore,
	useIsCasting,
	useCurrentCastDevice,
} = await import('../../player/engine')
const { PlayerEngine } = await import('../../../enums/player-engine')

const initial = usePlayerEngineStore.getState()

beforeEach(() => {
	resetNitroPlayerMock()
	usePlayerEngineStore.setState(initial, true)
})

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

describe('cast state hooks', () => {
	it('report no cast device when nothing is connected', () => {
		expect(useIsCasting()).toBe(false)
		expect(useCurrentCastDevice()).toBeUndefined()
	})

	it('follow a connected session', () => {
		nitroUseIsCasting.mockReturnValueOnce(true)
		useCastState.mockReturnValueOnce({
			state: 'connected',
			deviceName: 'Living Room',
			isCasting: true,
			isReady: true,
		} as never)

		expect(useIsCasting()).toBe(true)
		expect(useCurrentCastDevice()).toBe('Living Room')
	})

	it('follow a session from connecting to disconnected', () => {
		const session = (state: string, deviceName: string | null, isCasting: boolean) => {
			nitroUseIsCasting.mockReturnValueOnce(isCasting)
			useCastState.mockReturnValueOnce({
				state,
				deviceName,
				isCasting,
				isReady: true,
			} as never)
			return [useIsCasting(), useCurrentCastDevice()]
		}

		expect(session('connecting', 'Kitchen', false)).toEqual([false, 'Kitchen'])
		expect(session('connected', 'Kitchen', true)).toEqual([true, 'Kitchen'])
		expect(session('not_connected', null, false)).toEqual([false, undefined])
	})
})
