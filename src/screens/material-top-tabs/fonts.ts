import type { FontAsset } from 'nitro-ui-renderer'
import { figtreeFace, type FigtreeWeight } from '../../configs/styling/fonts'

const familyWeights: Record<string, FigtreeWeight> = {
	Light: 100,
	Regular: 300,
	Medium: 400,
	SemiBold: 500,
	Bold: 600,
	ExtraBold: 700,
	Black: 800,
}

/** Maps a PostScript name such as `Figtree-Bold` or `Figtree-BoldItalic` to its font file. */
export function resolveFigtreeFamily(fontFamily: string | undefined): FontAsset | undefined {
	const match = fontFamily?.match(/^Figtree-([A-Za-z]+?)(Italic)?$/)
	const weight = match?.[1] === undefined ? undefined : familyWeights[match[1]]
	if (match === null || match === undefined || weight === undefined) return undefined
	return figtreeFace[weight][match[2] === undefined ? 'normal' : 'italic']
}
