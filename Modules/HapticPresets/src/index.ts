import { HapticPresets } from './HapticPresets.nitro'

export const Presets = {
	dewdrop: () => HapticPresets.play('Dewdrop'),
	glitch: () => HapticPresets.play('Glitch'),
	peck: () => HapticPresets.play('Peck'),
	wisp: () => HapticPresets.play('Wisp'),
	wobble: () => HapticPresets.play('Wobble'),
}

export const Settings = {
	enableHaptics: (state: boolean) => HapticPresets.enableHaptics(state),
	enableSound: (state: boolean) => HapticPresets.enableSound(state),
}
