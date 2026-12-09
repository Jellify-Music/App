import type { FontAsset } from 'nitro-ui-renderer'
import { getFont, type FontWeight } from '../configs/styling/fonts'
import { useFontFamily } from '../stores/settings/app'
import type { FontWeightToken } from '../theme/tokens'

/** Resolves a weight token or numeric weight to a face of the font chosen in Appearance settings. */
export default function useFont(
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	return getFont(useFontFamily(), weight, isItalic)
}
