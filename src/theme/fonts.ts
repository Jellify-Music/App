import '../dorisha'
import type { FontAsset } from 'nitro-ui-renderer'
import { getFont as getDorishaFont } from 'dorisha/fonts'
import { DEFAULT_FONT_WEIGHT, type FontFamily, type FontWeight } from '../configs/styling/fonts'
import { fontWeightTokens, type FontWeightToken } from './font-weights'

/** A Jellify weight token ('4', '6', '8') or a numeric weight as a numeric weight. */
export function toFontWeight(weight: FontWeightToken | FontWeight | undefined): FontWeight {
	if (weight === undefined) return DEFAULT_FONT_WEIGHT
	return typeof weight === 'number' ? weight : (Number(fontWeightTokens[weight]) as FontWeight)
}

/** Resolves a Jellify weight token ('4', '6', '8') or a numeric weight to a face of `family`. */
export function getFont(
	family: FontFamily,
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	return getDorishaFont(family, toFontWeight(weight), isItalic) as FontAsset
}

/** Resolves a Jellify weight token ('4', '6', '8') or a numeric weight to a Figtree face. */
export function getFigtreeFont(
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	return getFont('figtree', weight, isItalic)
}
