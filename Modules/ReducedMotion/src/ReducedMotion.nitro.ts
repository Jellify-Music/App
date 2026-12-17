import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/ReducedMotion'

@iOS({ language: 'swift', implementation: { className: 'HybridReducedMotion' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridReducedMotion' } })
export declare class ReducedMotion extends HybridObject {
	static isEnabled(): boolean
	static setOnChange(listener: (enabled: boolean) => void): void
}
