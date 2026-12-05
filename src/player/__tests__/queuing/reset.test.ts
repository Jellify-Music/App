import { describe, expect, it } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'

const { usePlayerQueueStore } = await import('../../../stores/player/queue')
const { default: resetQueue } = await import('../../queuing/reset')

describe('resetQueue', () => {
	it('clears the queue store and leaves repeat mode alone', () => {
		const track = { id: 't' } as unknown as TrackItem
		const store = usePlayerQueueStore.getState()
		store.setQueue([track])
		store.setUnshuffledQueue([track])
		store.setShuffled(true)
		store.setQueueRef('Library')
		store.setCurrentIndex(0)
		store.setRepeatMode('Playlist')

		resetQueue()

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toEqual([])
		expect(state.unShuffledQueue).toEqual([])
		expect(state.shuffled).toBe(false)
		expect(state.queueRef).toBe('Recently Played')
		expect(state.currentIndex).toBeUndefined()
		expect(state.repeatMode).toBe('Playlist')
	})
})
