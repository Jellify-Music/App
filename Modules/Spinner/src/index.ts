import {
	processColor,
	registerView,
	viewPropsSetters,
	type ColorValue,
	type SharedViewProps,
} from 'nitro-ui-renderer'
import { Spinner as NativeSpinner, type SpinnerSize } from './Spinner.nitro'

export type { SpinnerSize }

export interface SpinnerProps extends SharedViewProps {
	size?: SpinnerSize
	color?: ColorValue
}

declare module 'nitro-ui-renderer' {
	interface ViewDefinitionMap {
		AppSpinner: { view: NativeSpinner; props: SpinnerProps }
	}
}

export const SPINNER_DIAMETER: Record<SpinnerSize, number> = { small: 20, large: 36 }

export const Spinner = registerView('AppSpinner', () => new NativeSpinner(), {
	...viewPropsSetters,
	size: (view, size) => {
		view.size = size ?? 'small'
	},
	color: (view, color) => {
		view.color = color === undefined ? undefined : processColor(color)
	},
})
