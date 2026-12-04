import type { FontAsset } from 'nitro-ui-renderer'
import black from '../../../assets/fonts/Figtree-Black.otf'
import blackItalic from '../../../assets/fonts/Figtree-BlackItalic.otf'
import bold from '../../../assets/fonts/Figtree-Bold.otf'
import boldItalic from '../../../assets/fonts/Figtree-BoldItalic.otf'
import extraBold from '../../../assets/fonts/Figtree-ExtraBold.otf'
import extraBoldItalic from '../../../assets/fonts/Figtree-ExtraBoldItalic.otf'
import italic from '../../../assets/fonts/Figtree-Italic.otf'
import light from '../../../assets/fonts/Figtree-Light.otf'
import lightItalic from '../../../assets/fonts/Figtree-LightItalic.otf'
import medium from '../../../assets/fonts/Figtree-Medium.otf'
import mediumItalic from '../../../assets/fonts/Figtree-MediumItalic.otf'
import regular from '../../../assets/fonts/Figtree-Regular.otf'
import semiBold from '../../../assets/fonts/Figtree-SemiBold.otf'
import semiBoldItalic from '../../../assets/fonts/Figtree-SemiBoldItalic.otf'
import { fontWeightTokens, type FontWeightToken } from '../../theme/tokens'

export type FigtreeWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900

export const figtreeFace: Record<FigtreeWeight, { normal: FontAsset; italic: FontAsset }> = {
	100: { normal: light, italic: lightItalic },
	200: { normal: light, italic: lightItalic },
	300: { normal: regular, italic: italic },
	400: { normal: medium, italic: mediumItalic },
	500: { normal: semiBold, italic: semiBoldItalic },
	600: { normal: bold, italic: boldItalic },
	700: { normal: extraBold, italic: extraBoldItalic },
	800: { normal: black, italic: blackItalic },
	900: { normal: black, italic: blackItalic },
}

export const DEFAULT_FONT_WEIGHT: FigtreeWeight = 300

/** Resolves a Jellify weight token ('4', '6', '8') or a numeric weight to a Figtree face. */
export function getFigtreeFont(
	weight: FontWeightToken | FigtreeWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	const resolved =
		weight === undefined
			? DEFAULT_FONT_WEIGHT
			: typeof weight === 'number'
				? weight
				: (Number(fontWeightTokens[weight]) as FigtreeWeight)
	const face = figtreeFace[resolved] ?? figtreeFace[DEFAULT_FONT_WEIGHT]
	return isItalic ? face.italic : face.normal
}
