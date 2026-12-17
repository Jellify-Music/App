import { describe, expect, it } from 'nitro-ui-harness'
import { Presets, Settings } from 'app-hapticpresets'
import { applyHapticFeedback } from '../../haptics'

describe('haptic presets', () => {
	it('plays every preset without throwing', () => {
		Settings.enableSound(false)
		Settings.enableHaptics(true)
		expect(() => Presets.peck()).not.toThrow()
		expect(() => Presets.dewdrop()).not.toThrow()
		expect(() => Presets.wobble()).not.toThrow()
		expect(() => Presets.glitch()).not.toThrow()
		expect(() => Presets.wisp()).not.toThrow()
	})

	it('applies each haptic kind', () => {
		for (const kind of ['info', 'success', 'error', 'fatal'] as const) {
			expect(() => applyHapticFeedback(kind)).not.toThrow()
		}
	})

	it('accepts the global toggles in any order', () => {
		expect(() => Settings.enableHaptics(false)).not.toThrow()
		expect(() => Presets.glitch()).not.toThrow()
		expect(() => Settings.enableHaptics(true)).not.toThrow()
	})
})
