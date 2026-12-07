import { Platform } from 'nitro-ui-core'
import { AlertDialog, type AlertButtonStyle } from './AlertDialog.nitro'

export type { AlertButtonStyle }

export interface AlertButton {
	text?: string
	onPress?: () => void
	style?: AlertButtonStyle
}

export type AlertButtons = AlertButton[]

export interface AlertOptions {
	cancelable?: boolean
	onDismiss?: () => void
}

const dialog = new AlertDialog()

function lastIndexOfStyle(buttons: AlertButtons, style: AlertButtonStyle) {
	return buttons.reduce((last, button, index) => (button.style === style ? index : last), -1)
}

function promptButtons(buttons: AlertButtons = []): AlertButtons {
	const cancel = lastIndexOfStyle(buttons, 'cancel')
	const destructive = lastIndexOfStyle(buttons, 'destructive')
	const shown = buttons.flatMap((button, index): AlertButtons => {
		if (!button.text && index === buttons.length - 1) return []
		const style =
			index === cancel ? 'cancel' : index === destructive ? 'destructive' : 'default'
		return [{ text: button.text, style, onPress: button.onPress }]
	})
	return shown.length > 0
		? shown
		: [{ text: 'OK', style: 'cancel', onPress: buttons[0]?.onPress }]
}

export const Alert = {
	alert(
		title: string | null | undefined,
		message?: string | null,
		buttons?: AlertButtons,
		options?: AlertOptions,
	): void {
		const shown = Platform.OS === 'ios' ? promptButtons(buttons) : (buttons ?? [{ text: 'OK' }])
		dialog.show(
			title ?? '',
			message ?? '',
			shown.map((button) => ({ text: button.text ?? '', style: button.style ?? 'default' })),
			options?.cancelable === true,
			(index) => shown[index]?.onPress?.(),
			() => options?.onDismiss?.(),
		)
	},
	isPresented: () => dialog.isPresented(),
	pressButton: (index: number) => dialog.pressButton(index),
}
