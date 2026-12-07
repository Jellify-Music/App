import { useState } from 'react'
import type { ReactNode } from 'react'
import { registerView, View, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import { Modal as NativeModal, type ModalAnimationType, type ModalWindowSize } from './Modal.nitro'

export type { ModalAnimationType }

export interface ModalProps {
	visible?: boolean
	transparent?: boolean
	animationType?: ModalAnimationType
	onRequestClose?: () => void
	children?: ReactNode
}

interface ModalHostProps extends SharedViewProps {
	visible: boolean
	transparent: boolean
	animationType: ModalAnimationType
	onRequestClose: (() => void) | undefined
	onDismiss: () => void
	onWindowSizeChange: (size: ModalWindowSize) => void
}

declare module 'nitro-ui-renderer' {
	interface ViewDefinitionMap {
		AppModal: { view: NativeModal; props: ModalHostProps }
	}
}

const ModalHost = registerView('AppModal', () => new NativeModal(), {
	...viewPropsSetters,
	visible: (view, visible) => {
		view.visible = visible
	},
	transparent: (view, transparent) => {
		view.transparent = transparent
	},
	animationType: (view, animationType) => {
		view.animationType = animationType
	},
	onRequestClose: (view, onRequestClose) => {
		view.onRequestClose = onRequestClose
	},
	onDismiss: (view, onDismiss) => {
		view.onDismiss = onDismiss
	},
	onWindowSizeChange: (view, onWindowSizeChange) => {
		view.onWindowSizeChange = onWindowSizeChange
	},
})

function dismissOnUnmount(host: NativeModal) {
	return () => {
		host.visible = false
		host.afterUpdate()
	}
}

export function Modal({
	visible = true,
	transparent = false,
	animationType = 'none',
	onRequestClose,
	children,
}: ModalProps) {
	const [size, setSize] = useState<ModalWindowSize | undefined>()
	const [isRendered, setIsRendered] = useState(visible)
	if (visible && !isRendered) setIsRendered(true)
	if (!visible && !isRendered) return null
	return (
		<ModalHost
			ref={dismissOnUnmount}
			visible={visible}
			transparent={transparent}
			animationType={animationType}
			onRequestClose={onRequestClose}
			onDismiss={() => setIsRendered(false)}
			onWindowSizeChange={setSize}
			layout={{
				position: 'absolute',
				top: 0,
				left: 0,
				width: size?.width,
				height: size?.height,
			}}>
			<View
				layout={{ flex: 1 }}
				style={{ background: transparent ? 'transparent' : 'white' }}>
				{children}
			</View>
		</ModalHost>
	)
}
