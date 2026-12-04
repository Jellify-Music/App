import {
	processColor,
	registerView,
	viewPropsSetters,
	type ColorValue,
	type SharedViewProps,
} from 'nitro-ui-renderer'
import { ProgressRing as NativeProgressRing } from './ProgressRing.nitro'
import { parsePath } from './parsePath'
import { VectorPath as NativeVectorPath } from './VectorPath.nitro'

export { parsePath }

export interface VectorPathProps extends SharedViewProps {
	/** SVG path data (M L H V C S Q T Z, absolute or relative). */
	d: string
	viewBox: [width: number, height: number]
	fill?: ColorValue
}

export interface ProgressRingProps extends SharedViewProps {
	/** Between 0 and 1. Changes animate over 300 ms, quad ease-out. */
	progress: number
	strokeWidth: number
	color?: ColorValue
}

declare module 'nitro-ui-renderer' {
	interface ViewDefinitionMap {
		AppVectorPath: { view: NativeVectorPath; props: VectorPathProps }
		AppProgressRing: { view: NativeProgressRing; props: ProgressRingProps }
	}
}

export const VectorPath = registerView('AppVectorPath', () => new NativeVectorPath(), {
	...viewPropsSetters,
	d: (view, d) => {
		view.commands = parsePath(d)
	},
	viewBox: (view, viewBox) => {
		view.viewBoxWidth = viewBox[0]
		view.viewBoxHeight = viewBox[1]
	},
	fill: (view, fill) => {
		view.fill = fill === undefined ? undefined : processColor(fill)
	},
})

export const ProgressRing = registerView('AppProgressRing', () => new NativeProgressRing(), {
	...viewPropsSetters,
	progress: (view, progress) => {
		view.progress = progress
	},
	strokeWidth: (view, strokeWidth) => {
		view.strokeWidth = strokeWidth
	},
	color: (view, color) => {
		view.color = color === undefined ? undefined : processColor(color)
	},
})
