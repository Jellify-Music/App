import { describe, expect, it } from 'nitro-ui-harness'
import { Cast } from 'nitro-ui-player'

const castStates = ['no_devices_available', 'not_connected', 'connecting', 'connected']

describe('google cast', () => {
	it('configures the cast context and reports a cast state', async () => {
		await Cast.configure()
		expect(castStates).toContain(Cast.getCastState())
		expect(Cast.isCasting()).toBe(false)
		expect(Cast.getCastDeviceName()).toBe(null)
	})

	it('presents the cast picker without throwing', () => {
		Cast.showCastPicker()
	})
})
