import type { FontAsset } from 'nitro-ui-renderer'
import type { FontWeight } from '../configs/styling/fonts'
import { useFont as useDorishaFont } from 'dorisha/fonts'
import { toFontWeight } from '../theme/fonts'
import type { FontWeightToken } from '../theme/tokens'

/** Resolves a weight token or numeric weight to a face of the font chosen in Appearance settings. */
export default function useFont(
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	return useDorishaFont(toFontWeight(weight), isItalic) as FontAsset
}
