import type { ToastShowParams } from './types'

interface ToastHandlers {
	show: (params: ToastShowParams) => void
	hide: () => void
}

let handlers: ToastHandlers | undefined

export function setToastHandlers(next: ToastHandlers | undefined) {
	handlers = next
}

const Toast = {
	show: (params: ToastShowParams) => handlers?.show(params),
	hide: () => handlers?.hide(),
}

export default Toast
