import { beforeEach, describe, expect, it, spyOn } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'

const { storage } = await import('../../../constants/storage')
const { usePlayerQueueStore, setNewQueue, clearQueueStore, updateQueueTracks } =
	await import('../../player/queue')

const initial = usePlayerQueueStore.getState()
const KEY = 'player-queue-storage'
const VERSION_KEY = 'storage-schema-version:player-queue-storage'

const track = (id: string, title = id) => ({ id, title }) as unknown as TrackItem
const tracks = (count: number) => Array.from({ length: count }, (_, i) => track(`t${i}`))
const persisted = () => JSON.parse(storage.getString(KEY)!)

beforeEach(() => {
	usePlayerQueueStore.setState(initial, true)
	storage.clearAll()
})

describe('queue store defaults', () => {
	it('matches the upstream defaults', () => {
		const state = usePlayerQueueStore.getState()
		expect(state.shuffled).toBe(false)
		expect(state.repeatMode).toBe('off')
		expect(state.queueRef).toBe('Recently Played')
		expect(state.unShuffledQueue).toEqual([])
		expect(state.queue).toEqual([])
		expect(state.currentIndex).toBeUndefined()
	})
})

describe('queue store persistence', () => {
	it('persists only the first 500 tracks of a 600-track queue', () => {
		usePlayerQueueStore.getState().setQueue(tracks(600))
		usePlayerQueueStore.getState().setUnshuffledQueue(tracks(700))

		const { state, version } = persisted()
		expect(version).toBe(0)
		expect(state.queue).toHaveLength(500)
		expect(state.queue[499].id).toBe('t499')
		expect(state.unShuffledQueue).toHaveLength(500)
		expect(usePlayerQueueStore.getState().queue).toHaveLength(600)
	})

	it('persists currentIndex as is when it points past the persisted queue', () => {
		usePlayerQueueStore.getState().setQueue(tracks(600))
		usePlayerQueueStore.getState().setCurrentIndex(550)
		expect(persisted().state.currentIndex).toBe(550)
	})

	it('rehydrates a stored queue', async () => {
		storage.set(VERSION_KEY, 2)
		storage.set(
			KEY,
			JSON.stringify({
				state: { queue: tracks(3), currentIndex: 1, shuffled: true, repeatMode: 'track' },
				version: 0,
			}),
		)
		await usePlayerQueueStore.persist.rehydrate()

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toHaveLength(3)
		expect(state.unShuffledQueue).toEqual([])
		expect(state.currentIndex).toBe(1)
		expect(state.shuffled).toBe(true)
		expect(state.repeatMode).toBe('track')
	})

	it('hydrates a corrupt value as an empty queue', async () => {
		const error = spyOn(console, 'error').mockImplementation(() => {})
		storage.set(VERSION_KEY, 2)
		usePlayerQueueStore.setState({ queue: tracks(2) })
		storage.set(KEY, '{not json')
		await usePlayerQueueStore.persist.rehydrate()

		expect(error).toHaveBeenCalledWith(
			'[Queue Storage] Failed to parse stored queue:',
			expect.anything(),
		)
		error.mockRestore()
		expect(usePlayerQueueStore.getState().queue).toEqual(tracks(2))
	})

	it('clears a queue stored under another schema version', async () => {
		storage.set(VERSION_KEY, 1)
		storage.set(KEY, JSON.stringify({ state: { queue: tracks(3) }, version: 0 }))
		usePlayerQueueStore.setState({ queue: [] })
		await usePlayerQueueStore.persist.rehydrate()

		expect(usePlayerQueueStore.getState().queue).toEqual([])
		expect(storage.getNumber(VERSION_KEY)).toBe(2)
	})
})

describe('queue store helpers', () => {
	it('setNewQueue sets queue, queueRef, index and shuffled in one update', () => {
		let updates = 0
		const unsubscribe = usePlayerQueueStore.subscribe(() => updates++)
		setNewQueue(tracks(2), 'Search', 1, true)
		unsubscribe()

		const state = usePlayerQueueStore.getState()
		expect(updates).toBe(1)
		expect(state.queue).toHaveLength(2)
		expect(state.queueRef).toBe('Search')
		expect(state.currentIndex).toBe(1)
		expect(state.shuffled).toBe(true)
	})

	it('clearQueueStore resets the queue state and repeat mode', () => {
		setNewQueue(tracks(2), 'Search', 1, true)
		usePlayerQueueStore.getState().setUnshuffledQueue(tracks(2))
		usePlayerQueueStore.getState().setRepeatMode('Playlist')
		clearQueueStore()

		const state = usePlayerQueueStore.getState()
		expect(state.shuffled).toBe(false)
		expect(state.queueRef).toBeUndefined()
		expect(state.unShuffledQueue).toEqual([])
		expect(state.queue).toEqual([])
		expect(state.currentIndex).toBeUndefined()
		expect(state.repeatMode).toBe('off')
	})

	it('updateQueueTracks replaces tracks by id in both queues', () => {
		usePlayerQueueStore.setState({
			queue: [track('a'), track('b')],
			unShuffledQueue: [track('b'), track('a'), track('c')],
		})
		updateQueueTracks([track('b', 'new')])

		const { queue, unShuffledQueue } = usePlayerQueueStore.getState()
		expect(queue.map((t) => t.title)).toEqual(['a', 'new'])
		expect(unShuffledQueue.map((t) => t.title)).toEqual(['new', 'a', 'c'])
	})
})
