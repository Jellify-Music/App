import { processColor, type ColorValue, type ViewSpec } from 'nitro-ui-renderer'

/** The styles that can animate, named as in NitroUI's `style` prop. */
export type AnimationStyle = {
	opacity?: number | undefined
	translateX?: number | undefined
	translateY?: number | undefined
	scale?: number | undefined
	cornerRadius?: number | undefined
	background?: ColorValue | undefined
}

const STYLE_KEYS = [
	'opacity',
	'translateX',
	'translateY',
	'scale',
	'cornerRadius',
	'background',
] as const satisfies (keyof AnimationStyle)[]

export const isSameStyle = (a: AnimationStyle, b: AnimationStyle) =>
	STYLE_KEYS.every((key) => a[key] === b[key])

/** Styles that are left out stay as they are on the view. */
export function applyStyle(view: ViewSpec, style: AnimationStyle) {
	const { opacity, translateX, translateY, scale, cornerRadius, background } = style
	if (opacity !== undefined) view.opacity = opacity
	if (translateX !== undefined || translateY !== undefined)
		view.setTranslation(translateX ?? view.translation.x, translateY ?? view.translation.y, 0)
	if (scale !== undefined) view.setScale(scale, scale, 1)
	if (cornerRadius !== undefined) view.cornerRadius = cornerRadius
	if (background !== undefined) view.setBackgroundColor(processColor(background))
}
