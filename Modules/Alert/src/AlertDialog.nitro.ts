import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/AlertDialog'

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive'

export interface AlertDialogButton {
	text: string
	style: AlertButtonStyle
}

@iOS({ language: 'swift', implementation: { className: 'HybridAlertDialog' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridAlertDialog' } })
export declare class AlertDialog extends HybridObject {
	public constructor()
	show(
		title: string,
		message: string,
		buttons: AlertDialogButton[],
		cancelable: boolean,
		onAction: (index: number) => void,
		onDismiss: () => void,
	): void
	isPresented(): boolean
	pressButton(index: number): void
}
