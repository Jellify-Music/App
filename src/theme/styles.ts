import './unistyles'
import { StyleSheet } from 'unistyles'
import { fontSizeTokens, type FontSizeToken } from './tokens'
import type { ThemeKey } from './resolve'

/** The line height Tamagui's body font gives each font size token. */
export const fontLineHeights = {
	'1': 18,
	'2': 20,
	'3': 21,
	'4': 23,
	'5': 24,
	'6': 27,
	'7': 33,
	'8': 38,
	'9': 44,
	'10': 57,
} as const satisfies Record<FontSizeToken, number>

/** NitroUI draws a radius larger than the view as a pill, like `rounded-full`. */
export const FULL_RADIUS = 99999

/** Styles that follow the active theme. */
export const themed = StyleSheet.create((theme) => ({
	background: (key: ThemeKey) => ({ background: theme[key] }),
	border: (key: ThemeKey) => ({ borderColor: theme[key] }),
	text: (key: ThemeKey) => ({ color: theme[key] }),
	plainBackground: { background: theme.background },
	screen: { flex: 1, background: theme.background },
	hairline: { height: 1, background: theme.borderColor },
	outlined: { borderWidth: 1, borderColor: theme.borderColor },
	selectable: (selected: boolean) => ({
		background: selected ? theme.background25 : theme.background,
		borderColor: selected ? theme.primary : theme.borderColor,
	}),
}))

/** Static styles shared across screens. */
export const shared = StyleSheet.create({
	fontSize: (token: FontSizeToken) => ({
		fontSize: fontSizeTokens[token],
		lineHeight: fontLineHeights[token],
	}),
	center: { alignItems: 'center', justifyContent: 'center' },
	row: { flexDirection: 'row', alignItems: 'center' },
	pill: { cornerRadius: FULL_RADIUS },
})
