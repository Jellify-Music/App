import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/ViewInsets'

@iOS({ language: 'swift', implementation: { className: 'HybridViewInsets' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridViewInsets' } })
export declare class ViewInsets extends HybridObject {
	public constructor()
	/**
	 * The left, top, right and bottom insets in pixels between the bounds of the text view
	 * with this testID and its text, or an empty array when no text view has the testID.
	 */
	getTextInsets(testID: string): number[]
}
