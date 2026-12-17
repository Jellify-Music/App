import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import type { TrackItem } from 'nitro-ui-player'
import { storage } from '../../../constants/storage'
import { POSITION_PERSISTENCE_INTERVAL } from '../../../configs/player/reporting.config'
import { usePlayerPlaybackStore } from '../../player/playback'
import { usePlayerQueueStore } from '../../player/queue'

const QUEUE_KEY = 'player-queue-storage'
const QUEUE_VERSION_KEY = 'storage-schema-version:player-queue-storage'
const PLAYBACK_KEY = 'player-playback-storage'
const KEYS = [QUEUE_KEY, QUEUE_VERSION_KEY, PLAYBACK_KEY]

const tracks = (count: number) =>
	Array.from({ length: count }, (_, i) => ({ id: `t${i}` }) as unknown as TrackItem)

describe('player stores on native MMKV', () => {
	const previous = new Map<string, string | number | undefined>()
	const initialQueue = usePlayerQueueStore.getState()
	const initialPlayback = usePlayerPlaybackStore.getState()

	beforeAll(() => {
		previous.set(QUEUE_KEY, storage.getString(QUEUE_KEY))
		previous.set(QUEUE_VERSION_KEY, storage.getNumber(QUEUE_VERSION_KEY))
		previous.set(PLAYBACK_KEY, storage.getString(PLAYBACK_KEY))
	})

	afterAll(async () => {
		KEYS.forEach((key) => storage.remove(key))
		usePlayerQueueStore.setState(initialQueue, true)
		usePlayerPlaybackStore.setState(initialPlayback, true)
		previous.forEach((value, key) => {
			if (value !== undefined) storage.set(key, value)
		})
		await usePlayerQueueStore.persist.rehydrate()
		await usePlayerPlaybackStore.persist.rehydrate()
	})

	it('persists at most 500 tracks under the upstream key and shape', () => {
		usePlayerQueueStore.getState().setQueue(tracks(600))
		usePlayerQueueStore.getState().setCurrentIndex(550)

		const persisted = JSON.parse(storage.getString(QUEUE_KEY)!)
		expect(persisted.version).toBe(0)
		expect(persisted.state.queue).toHaveLength(500)
		expect(persisted.state.currentIndex).toBe(550)
		expect(storage.getNumber(QUEUE_VERSION_KEY)).toBe(2)
	})

	it('rehydrates the persisted queue with missing lists defaulted', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		storage.set(
			QUEUE_KEY,
			JSON.stringify({ state: { queue: tracks(2), currentIndex: 1 }, version: 0 }),
		)
		await usePlayerQueueStore.persist.rehydrate()

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toHaveLength(2)
		expect(state.unShuffledQueue).toEqual([])
		expect(state.currentIndex).toBe(1)
	})

	it('hydrates a corrupt value without throwing', async () => {
		storage.set(QUEUE_KEY, '{not json')
		await usePlayerQueueStore.persist.rehydrate()
		expect(usePlayerQueueStore.getState().queue).toHaveLength(2)
	})

	it('clears a queue stored under another schema version', async () => {
		usePlayerQueueStore.setState({ queue: [] })
		storage.set(QUEUE_VERSION_KEY, 1)
		storage.set(QUEUE_KEY, JSON.stringify({ state: { queue: tracks(3) }, version: 0 }))
		await usePlayerQueueStore.persist.rehydrate()

		expect(usePlayerQueueStore.getState().queue).toEqual([])
		expect(storage.getNumber(QUEUE_VERSION_KEY)).toBe(2)
	})

	it('persists the playback position under its upstream key', () => {
		expect(POSITION_PERSISTENCE_INTERVAL).toBe(15_000)
		storage.remove(PLAYBACK_KEY)
		usePlayerPlaybackStore.getState().setPosition(42)

		const persisted = JSON.parse(storage.getString(PLAYBACK_KEY)!)
		expect(persisted.version).toBe(0)
		expect(typeof persisted.state.position).toBe('number')
	})
})
