import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { spaceTokens } from '../../theme/tokens'

/** Upstream's SizableText line box (22 pt) as React Native lays it out, in device pixels. */
const UPSTREAM_TEXT_LINE_PIXELS: Record<string, number> = {
	'ios@3': 67,
	'android@2.625': 58,
}

export const displayScale = getDisplayScaleSync()
export const device = `${Platform.OS}@${displayScale}`

/** Track and ItemRow: `padding='2'` around two SizableText lines. */
export function upstreamRowPixels(): number | undefined {
	const line = UPSTREAM_TEXT_LINE_PIXELS[device]
	if (line === undefined) return undefined
	return Math.round(2 * spaceTokens['2'] * displayScale) + 2 * line
}
