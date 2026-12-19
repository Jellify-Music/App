import { describe, expect, it, mock } from 'bun:test'

let current: unknown
mock.module('../../stores/player/queue', () => ({ useCurrentTrack: () => current }))

const { default: useIsMiniPlayerActive } = await import('../use-mini-player')

describe('useIsMiniPlayerActive', () => {
	it('is false without a current track', () => {
		current = undefined
		expect(useIsMiniPlayerActive()).toBe(false)
	})

	it('is true with a current track', () => {
		current = { id: 'a' }
		expect(useIsMiniPlayerActive()).toBe(true)
	})
})
