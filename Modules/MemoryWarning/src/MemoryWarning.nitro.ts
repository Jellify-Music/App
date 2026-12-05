import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/MemoryWarning'

@iOS({ language: 'swift', implementation: { className: 'HybridMemoryWarning' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridMemoryWarning' } })
export declare class MemoryWarning extends HybridObject {
	static setOnMemoryWarning(listener: () => void): void
}
