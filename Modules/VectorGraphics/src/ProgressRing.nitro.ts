import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/ProgressRing'

@iOS({ language: 'swift', implementation: { className: 'HybridProgressRing' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridProgressRing' } })
export declare class ProgressRing extends View {
	public constructor()
	progress: number
	strokeWidth: number
	color: number | undefined
}
