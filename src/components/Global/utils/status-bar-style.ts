import type { StatusBarStyle } from 'app-statusbar'

export function statusBarStyleFor(
	isLightMode: boolean,
	invertColors: boolean | undefined,
): StatusBarStyle {
	return isLightMode || (invertColors && !isLightMode) ? 'dark-content' : 'light-content'
}
