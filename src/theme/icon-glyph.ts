import glyphMap from '@nitro-ui-vector-icons/material-design-icons/glyphmaps/MaterialDesignIcons.json'

export type MaterialDesignIconsIconName = keyof typeof glyphMap

export function resolveGlyph(name: string): string {
	const codePoint = (glyphMap as Record<string, number | undefined>)[name]
	if (codePoint === undefined) {
		console.warn(`Icon: unknown Material Design Icons name "${name}"`)
		return '?'
	}
	return String.fromCodePoint(codePoint)
}
