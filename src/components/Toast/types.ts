import type { ReactElement } from 'react'

export type ToastType = 'success' | 'info' | 'error'

export interface ToastShowParams {
	type?: ToastType
	text1?: string
	text2?: string
	onPress?: () => void
	visibilityTime?: number
	autoHide?: boolean
}

export interface ToastProps {
	text1?: string | undefined
	text2?: string | undefined
	onPress?: (() => void) | undefined
}

export type ToastConfig = Record<ToastType, (props: ToastProps) => ReactElement>
