import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/HapticPresets'

@iOS({ language: 'swift', implementation: { className: 'HybridHapticPresets' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridHapticPresets' } })
export declare class HapticPresets extends HybridObject {
	static play(name: string): void
	static enableHaptics(state: boolean): void
	static enableSound(state: boolean): void
}
