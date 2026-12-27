import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/Ripple'

/**
 * A container that draws Material's touch ripple over its children on Android. iOS has no ripple, so there it's
 * a plain container.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridRipple' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridRipple' } })
export declare class Ripple extends View {
	public constructor()
	/** The ripple's colour as `0xRRGGBBAA`, or `undefined` for the platform's default. */
	rippleColor: number | undefined
	/** The corner radius in points that the ripple is clipped to, to match the shape it's drawn over. */
	rippleCornerRadius: number
}
