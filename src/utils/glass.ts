import { processColor, type ColorValue } from 'nitro-ui-renderer'

const glassTintAlpha = 0xcc

/** Tints Liquid Glass with a colour at reduced alpha, so the material still reads as glass. */
export function glassTint(color: ColorValue): number {
	return ((processColor(color) & ~0xff) | glassTintAlpha) >>> 0
}
