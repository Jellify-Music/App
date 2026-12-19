import { Application } from 'nitro-ui-renderer'

export function supportedShadow<T extends readonly object[]>(shadow: T | undefined) {
	return Application.supportsShadows ? shadow : undefined
}
