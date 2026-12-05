import { afterEach, beforeEach, describe, expect, it, jest } from 'bun:test'

const { storage } = await import('../../../constants/storage')
const { usePlayerPlaybackStore, setPlaybackPosition } = await import('../../player/playback')
const { POSITION_PERSISTENCE_INTERVAL } = await import('../../../configs/player/reporting.config')

const KEY = 'player-playback-storage'
const stored = () => JSON.parse(storage.getString(KEY)!).state.position

beforeEach(() => {
	jest.useFakeTimers()
	storage.clearAll()
	usePlayerPlaybackStore.setState({ position: 0 })
})

afterEach(() => {
	jest.advanceTimersByTime(POSITION_PERSISTENCE_INTERVAL)
	jest.useRealTimers()
})

describe('playback store', () => {
	it('starts at position 0', () => {
		expect(usePlayerPlaybackStore.getState().position).toBe(0)
	})

	it('persists the first write immediately and throttles the rest to 15 seconds', () => {
		expect(POSITION_PERSISTENCE_INTERVAL).toBe(15_000)
		jest.advanceTimersByTime(POSITION_PERSISTENCE_INTERVAL)
		storage.clearAll()

		setPlaybackPosition(1)
		expect(stored()).toBe(1)

		setPlaybackPosition(2)
		setPlaybackPosition(3)
		jest.advanceTimersByTime(14_000)
		expect(stored()).toBe(1)
		expect(usePlayerPlaybackStore.getState().position).toBe(3)

		jest.advanceTimersByTime(1_000)
		expect(stored()).toBe(3)
	})
})
