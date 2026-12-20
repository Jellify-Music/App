import { describe, expect, it } from 'nitro-ui-harness'
import { Cast } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'

const castStates = ['no_devices_available', 'not_connected', 'connecting', 'connected']

describe('google cast', () => {
	it('configures the cast context and reports a cast state', async () => {
		await Cast.configure()
		expect(castStates).toContain(Cast.getCastState())
		expect(Cast.isCasting()).toBe(false)
		expect(Cast.getCastDeviceName()).toBe(null)
	})

	// Android's picker is a MediaRouteChooserDialog with no way to close it from JS: it stays open for
	// the rest of the run and keeps window focus, so no later test can open the keyboard. It also
	// catches every exception itself, so the test could not fail there.
	const itShowsPicker = Platform.OS === 'ios' ? it : it.skip
	itShowsPicker('presents the cast picker without throwing', () => {
		Cast.showCastPicker()
	})
})
