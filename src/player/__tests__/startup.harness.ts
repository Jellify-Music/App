import { describe, expect, it } from 'nitro-ui-harness'
import { Cast, DownloadManager } from 'nitro-ui-player'

const castStates = ['no_devices_available', 'not_connected', 'connecting', 'connected']

describe('player start-up work deferred off the launch path', () => {
	it('answers download queries straight after load', async () => {
		const downloads = await DownloadManager.getAllDownloadedTracks()
		expect(Array.isArray(downloads)).toBe(true)
	})

	it('accepts Cast.configure(id) straight after load', async () => {
		await Cast.configure('CC1AD845')
		await new Promise((resolve) => setTimeout(resolve, 1000))
		expect(castStates).toContain(Cast.getCastState())
	})
})
