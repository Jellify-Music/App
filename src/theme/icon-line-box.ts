const UNITS_PER_EM = 512
const BBOX_ASCENT = 453
const BBOX_DESCENT = 66
const HHEA_ASCENT = 448

export interface IconLineBox {
	fontSize: number
	height: number
	baselineShift: number
}

export function iconLineBox(
	size: number,
	platform: 'ios' | 'android',
	displayScale: number,
): IconLineBox {
	if (platform === 'ios') return { fontSize: size, height: size, baselineShift: 0 }
	const pixels = Math.ceil(Math.fround(Math.fround(size) * Math.fround(displayScale)))
	const above = Math.ceil((BBOX_ASCENT * pixels) / UNITS_PER_EM)
	const below = Math.ceil((BBOX_DESCENT * pixels) / UNITS_PER_EM)
	const glyphAbove = -Math.round((-HHEA_ASCENT * pixels) / UNITS_PER_EM)
	return {
		fontSize: sizeDrawnAtMost(pixels, displayScale),
		height: (above + below) / displayScale,
		baselineShift: (above - glyphAbove) / displayScale,
	}
}

function sizeDrawnAtMost(pixels: number, displayScale: number): number {
	const size = pixels / displayScale
	const drawn = Math.fround(Math.fround(size) * Math.fround(displayScale))
	return drawn > pixels ? (pixels - 1 / 1024) / displayScale : size
}
