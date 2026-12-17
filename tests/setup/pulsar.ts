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

mock.module('app-reducedmotion', () => ({
	isReducedMotionEnabled: mock(() => false),
	setOnReducedMotionChange: mock(),
}))
