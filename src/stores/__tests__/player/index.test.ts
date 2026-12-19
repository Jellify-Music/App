import { beforeEach, describe, expect, it } from 'bun:test'

const { default: usePlayerStore } = await import('../../player')

const initial = usePlayerStore.getState()

beforeEach(() => usePlayerStore.setState(initial, true))

describe('player UI store', () => {
	it('starts closed, without lyrics and without multiple artists', () => {
		const state = usePlayerStore.getState()
		expect(state.isPlayerOpen).toBe(false)
		expect(state.displayLyrics).toBe(false)
		expect(state.multipleArtists).toBeUndefined()
	})

	it('sets the flags', () => {
		const { setPlayerOpen, setDisplayLyrics, setMultipleArtists } = usePlayerStore.getState()
		setPlayerOpen(true)
		setDisplayLyrics(true)
		setMultipleArtists([{ Id: 'a', Name: 'A' }])

		const state = usePlayerStore.getState()
		expect(state.isPlayerOpen).toBe(true)
		expect(state.displayLyrics).toBe(true)
		expect(state.multipleArtists).toEqual([{ Id: 'a', Name: 'A' }])
	})
})
