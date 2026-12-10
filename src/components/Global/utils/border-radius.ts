/**
 * Upstream sizes artwork with Tamagui size tokens. Tamagui lays the image out at the size token but
 * `getTokenValue` resolves the corner radius from the first scale that has the key: radius, then space.
 */
export const artworkTokens = {
	'3': { size: 36, radius: 7 },
	'4': { size: 44, radius: 9 },
	'6': { size: 64, radius: 16 },
	'11': { size: 124, radius: 42 },
	'14': { size: 184, radius: 116 },
	'15': { size: 204, radius: 130 },
} as const

export type ArtworkToken = keyof typeof artworkTokens

export function isArtworkToken(value: unknown): value is ArtworkToken {
	return typeof value === 'string' && value in artworkTokens
}

const tokenRadius = (width: string) => (isArtworkToken(width) ? artworkTokens[width].radius : NaN)

/**
 * Get the border radius for the image
 * @param circular - Whether the image is circular
 * @param width - The width of the image
 * @returns The border radius of the image
 */
export function getBorderRadius(
	circular: boolean | undefined,
	width: ArtworkToken | string | number,
): number {
	let borderRadius

	if (circular) {
		borderRadius =
			typeof width === 'number'
				? width
				: typeof width === 'boolean' || (typeof width === 'string' && width.endsWith('%'))
					? 186 * 25
					: tokenRadius(width) * 25
	} else {
		borderRadius =
			typeof width === 'number'
				? width / 25
				: typeof width === 'boolean' || (typeof width === 'string' && width.endsWith('%'))
					? 5
					: Math.log(tokenRadius(width))
	}

	return Number.isFinite(borderRadius) && borderRadius > 0 ? borderRadius : 0
}

/** NitroUI doesn't cap an Image's corner radius at half the smaller side like React Native (#386). */
export function clampRadius(
	radius: number,
	width: number | `${number}%`,
	height: number | `${number}%`,
): number {
	if (typeof width !== 'number' || typeof height !== 'number') return radius
	return Math.min(radius, width / 2, height / 2)
}
