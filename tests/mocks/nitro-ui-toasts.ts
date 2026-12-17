import type { ToastOptions } from 'nitro-ui-toasts'

export const toast = {
	show: (_options: ToastOptions) => 'toast-mock',
	update: (_id: string, _options: ToastOptions) => {},
	dismiss: (_id?: string) => {},
}

export const configureToasts = () => {}
export const setToastInsets = () => {}
export const registerToastIconFont = () => {}
