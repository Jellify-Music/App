import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/VectorPath'

@iOS({ language: 'swift', implementation: { className: 'HybridVectorPath' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridVectorPath' } })
export declare class VectorPath extends View {
	public constructor()
	commands: number[]
	viewBoxWidth: number
	viewBoxHeight: number
	fill: number | undefined
}
