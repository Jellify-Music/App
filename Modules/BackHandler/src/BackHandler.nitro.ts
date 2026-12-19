import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/BackHandler'

@iOS({ language: 'swift', implementation: { className: 'HybridBackHandler' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBackHandler' } })
export declare class BackHandler extends HybridObject {
	public constructor()
	setHandler(onBack: (() => void) | undefined): void
}
