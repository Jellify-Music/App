import { iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/HitTestProbe'

@iOS({ language: 'swift', implementation: { className: 'HybridHitTestProbe' } })
export declare class HitTestProbe extends HybridObject {
	static hitTestID(x: number, y: number): string | undefined
}
