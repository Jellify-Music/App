export const fontWeightTokens = {
	'4': '300',
	'6': '600',
	'8': '900',
} as const

export type FontWeightToken = keyof typeof fontWeightTokens
