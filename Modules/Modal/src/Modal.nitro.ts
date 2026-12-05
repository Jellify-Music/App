import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/Modal'

export type ModalAnimationType = 'fade' | 'none'

export interface ModalWindowSize {
	width: number
	height: number
}

@iOS({ language: 'swift', implementation: { className: 'HybridModal' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridModal' } })
export declare class Modal extends View {
	public constructor()
	visible: boolean
	transparent: boolean
	animationType: ModalAnimationType
	onDismiss: (() => void) | undefined
	onRequestClose: (() => void) | undefined
	onWindowSizeChange: ((size: ModalWindowSize) => void) | undefined
}
