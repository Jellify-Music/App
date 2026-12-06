import { StatusBar as NativeStatusBar, type StatusBarStyleName } from './StatusBar.nitro'

export type StatusBarStyle = 'default' | 'light-content' | 'dark-content'

const names: Record<StatusBarStyle, StatusBarStyleName> = {
	default: 'default',
	'light-content': 'light',
	'dark-content': 'dark',
}

const styles: Record<StatusBarStyleName, StatusBarStyle> = {
	default: 'default',
	light: 'light-content',
	dark: 'dark-content',
}

const native = new NativeStatusBar()

export const StatusBar = {
	setBarStyle(style: StatusBarStyle): void {
		native.setStyle(names[style])
	},
	setModalOpen(open: boolean): void {
		native.setModalOpen(open)
	},
	getModalCount(): number {
		return native.getModalCount()
	},
	getBarStyle(): StatusBarStyle {
		return styles[native.getStyle()]
	},
	isDarkContent(): boolean {
		return native.isDarkContent()
	},
}
