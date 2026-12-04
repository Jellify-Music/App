import { mock } from 'bun:test'

mock.module('app-hapticpresets', () => ({
	Presets: {
		peck: mock(),
		dewdrop: mock(),
		wobble: mock(),
		glitch: mock(),
		wisp: mock(),
	},
	Settings: {
		enableHaptics: mock(),
		enableSound: mock(),
	},
}))
