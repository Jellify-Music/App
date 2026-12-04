import { Platform } from 'nitro-ui-core'
import { describe, expect, it } from 'nitro-ui-harness'
import { TrackPlayer } from 'nitro-ui-player'

describe('native modules', () => {
	it('reports the platform from nitro-ui-core', () => {
		expect(['ios', 'android']).toContain(Platform.OS)
	})

	it('calls nitro-ui-player through its native module', async () => {
		const state = await TrackPlayer.getState()
		expect(typeof state.currentPosition).toBe('number')
		expect(state.currentState).toBeDefined()
	})
})
