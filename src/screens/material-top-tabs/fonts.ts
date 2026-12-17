import type { FontAsset } from 'nitro-ui-renderer'
import type { FontFamily, FontWeight } from '../../configs/styling/fonts'
import { getFont } from '../../theme/fonts'

const familyWeights: Record<string, FontWeight> = {
	Light: 100,
	Regular: 300,
	Medium: 400,
	SemiBold: 500,
	Bold: 600,
	ExtraBold: 700,
	Black: 800,
}

/**
 * Maps a PostScript name such as `Figtree-Bold` or `Figtree-BoldItalic` to the matching
 * face of `family`, the font chosen in Appearance settings.
 */
export function resolveFigtreeFamily(
	fontFamily: string | undefined,
	family: FontFamily,
): FontAsset | undefined {
	const match = fontFamily?.match(/^Figtree-([A-Za-z]+?)(Italic)?$/)
	const weight = match?.[1] === undefined ? undefined : familyWeights[match[1]]
	if (match === null || match === undefined || weight === undefined) return undefined
	return getFont(family, weight, match[2] !== undefined)
}
