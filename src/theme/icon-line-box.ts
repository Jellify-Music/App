const UNITS_PER_EM = 512
const BBOX_ASCENT = 453
const BBOX_DESCENT = 66
const HHEA_ASCENT = 448

export interface IconLineBox {
	width?: number
	height: number
	baselineShift: number
}

export function iconLineBox(
	size: number,
	platform: 'ios' | 'android',
	displayScale: number,
): IconLineBox {
	if (platform === 'ios') {
		const side = (Math.floor(size * displayScale) + 1) / displayScale
		const ascent = (HHEA_ASCENT * size * displayScale) / UNITS_PER_EM
		return {
			width: side,
			height: side,
			baselineShift: (Math.ceil(ascent) - Math.round(ascent)) / displayScale,
		}
	}
	const pixels = Math.ceil(Math.fround(Math.fround(size) * Math.fround(displayScale)))
	const above = Math.ceil((BBOX_ASCENT * pixels) / UNITS_PER_EM)
	const below = Math.ceil((BBOX_DESCENT * pixels) / UNITS_PER_EM)
	const glyphAbove = -Math.round((-HHEA_ASCENT * pixels) / UNITS_PER_EM)
	return {
		height: (above + below) / displayScale,
		baselineShift: (above - glyphAbove) / displayScale,
	}
}
