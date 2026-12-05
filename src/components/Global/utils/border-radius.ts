import { getTokenValue } from '../../../theme/helpers'
import type { SizeToken } from '../../../theme/tokens'

/**
 * Get the border radius for the image
 * @param circular - Whether the image is circular
 * @param width - The width of the image
 * @returns The border radius of the image
 */
export function getBorderRadius(
	circular: boolean | undefined,
	width: SizeToken | string | number,
): number {
	let borderRadius

	if (circular) {
		borderRadius =
			typeof width === 'number'
				? width
				: typeof width === 'boolean' || (typeof width === 'string' && width.endsWith('%'))
					? getTokenValue('20')! * 25
					: getTokenValue(width)! * 25
	} else {
		borderRadius =
			typeof width === 'number'
				? width / 25
				: typeof width === 'boolean' || (typeof width === 'string' && width.endsWith('%'))
					? getTokenValue('2')!
					: Math.log(getTokenValue(width)!)
	}

	return Number.isFinite(borderRadius) && borderRadius > 0 ? borderRadius : 0
}
