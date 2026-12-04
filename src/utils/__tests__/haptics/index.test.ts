import { beforeEach, describe, expect, test } from 'bun:test'
import { Presets } from 'app-hapticpresets'
import { Haptics } from '../../../configs/haptics.config'
import { applyHapticFeedback } from '../../haptics'

beforeEach(() => {
	Object.values(Presets).forEach((preset) =>
		(preset as ReturnType<typeof import('bun:test').mock>).mockClear(),
	)
})

describe('applyHapticFeedback', () => {
	test('maps each kind to its Pulsar preset', () => {
		expect(Haptics.info).toBe(Presets.peck)
		expect(Haptics.success).toBe(Presets.dewdrop)
		expect(Haptics.error).toBe(Presets.wobble)
		expect(Haptics.fatal).toBe(Presets.glitch)
	})

	test.each([
		['info', Presets.peck],
		['success', Presets.dewdrop],
		['error', Presets.wobble],
		['fatal', Presets.glitch],
	] as const)('%s plays its preset once', (kind, preset) => {
		applyHapticFeedback(kind)
		expect(preset).toHaveBeenCalledTimes(1)
	})
})
