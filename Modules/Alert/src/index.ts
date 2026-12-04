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

export const Alert = {
	alert(
		title: string | null | undefined,
		message?: string | null,
		buttons?: AlertButtons,
		options?: AlertOptions,
	): void {
		const shown: AlertButtons = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }]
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
