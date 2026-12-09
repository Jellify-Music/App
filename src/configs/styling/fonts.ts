import type { FontAsset } from 'nitro-ui-renderer'
import alloBlack from '../../../assets/fonts/Allo-Black.otf'
import alloBlackOblique from '../../../assets/fonts/Allo-BlackOblique.otf'
import alloBold from '../../../assets/fonts/Allo-Bold.otf'
import alloBoldOblique from '../../../assets/fonts/Allo-BoldOblique.otf'
import alloExtraBold from '../../../assets/fonts/Allo-ExtraBold.otf'
import alloExtraBoldOblique from '../../../assets/fonts/Allo-ExtraBoldOblique.otf'
import alloLight from '../../../assets/fonts/Allo-Light.otf'
import alloLightOblique from '../../../assets/fonts/Allo-LightOblique.otf'
import alloMedium from '../../../assets/fonts/Allo-Medium.otf'
import alloMediumOblique from '../../../assets/fonts/Allo-MediumOblique.otf'
import alloOblique from '../../../assets/fonts/Allo-Oblique.otf'
import alloRegular from '../../../assets/fonts/Allo-Regular.otf'
import alloSemiBold from '../../../assets/fonts/Allo-SemiBold.otf'
import alloSemiBoldOblique from '../../../assets/fonts/Allo-SemiBoldOblique.otf'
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

export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900

export type FontFamily = 'allo' | 'figtree'

export const FONT_FAMILIES: FontFamily[] = ['allo', 'figtree']

export const DEFAULT_FONT_FAMILY: FontFamily = 'allo'

type FontFaces = Record<FontWeight, { normal: FontAsset; italic: FontAsset }>

export const figtreeFace: FontFaces = {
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

export const alloFace: FontFaces = {
	100: { normal: alloLight, italic: alloLightOblique },
	200: { normal: alloLight, italic: alloLightOblique },
	300: { normal: alloRegular, italic: alloOblique },
	400: { normal: alloMedium, italic: alloMediumOblique },
	500: { normal: alloSemiBold, italic: alloSemiBoldOblique },
	600: { normal: alloBold, italic: alloBoldOblique },
	700: { normal: alloExtraBold, italic: alloExtraBoldOblique },
	800: { normal: alloBlack, italic: alloBlackOblique },
	900: { normal: alloBlack, italic: alloBlackOblique },
}

export const fontFaces: Record<FontFamily, FontFaces> = {
	allo: alloFace,
	figtree: figtreeFace,
}

export const DEFAULT_FONT_WEIGHT: FontWeight = 300

/** Resolves a Jellify weight token ('4', '6', '8') or a numeric weight to a face of `family`. */
export function getFont(
	family: FontFamily,
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	const resolved =
		weight === undefined
			? DEFAULT_FONT_WEIGHT
			: typeof weight === 'number'
				? weight
				: (Number(fontWeightTokens[weight]) as FontWeight)
	const faces = fontFaces[family] ?? fontFaces[DEFAULT_FONT_FAMILY]
	const face = faces[resolved] ?? faces[DEFAULT_FONT_WEIGHT]
	return isItalic ? face.italic : face.normal
}

/** Resolves a Jellify weight token ('4', '6', '8') or a numeric weight to a Figtree face. */
export function getFigtreeFont(
	weight: FontWeightToken | FontWeight | undefined,
	isItalic?: boolean,
): FontAsset {
	return getFont('figtree', weight, isItalic)
}
