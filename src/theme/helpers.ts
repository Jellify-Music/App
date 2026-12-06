import {
	fontSizeTokens,
	radiusTokens,
	sizeTokens,
	spaceTokens,
	zIndexTokens,
	type FontSizeToken,
	type RadiusToken,
	type SizeToken,
	type SpaceToken,
} from './tokens'

export const size = (token: SizeToken): number => sizeTokens[token]

export const space = (token: SpaceToken): number => spaceTokens[token]

export const radius = (token: RadiusToken): number => radiusTokens[token]

export const fontSize = (token: FontSizeToken): number => fontSizeTokens[token]

/** Resolves a font size token or a raw pixel size. */
export function getFontSize(value: FontSizeToken | number | undefined): number {
	if (typeof value === 'number') return value
	return fontSizeTokens[value ?? '4']
}

const tokenGroups: readonly Record<string, number>[] = [
	radiusTokens,
	zIndexTokens,
	spaceTokens,
	sizeTokens,
]

/** Resolves a token name against the first group that defines it: radius, zIndex, space, size. */
export function getTokenValue(token: string): number | undefined {
	return tokenGroups.find((group) => token in group)?.[token]
}
