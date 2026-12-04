import type {
	LongPressGestureRecognizer,
	PanGestureRecognizer,
	TapGestureRecognizer,
	ViewSpec,
} from 'nitro-ui-renderer'
import type { GestureGroup, GestureLeaf } from './arbiter'

export type GestureEvent = {
	translationX: number
	translationY: number
	velocityX: number
	velocityY: number
	view?: ViewSpec
}

export type FinalizeEvent = GestureEvent & { canceled: boolean }

export type Gesture = {
	recognizers: (PanGestureRecognizer | LongPressGestureRecognizer | TapGestureRecognizer)[]
	node: GestureGroup | GestureLeaf
}

export const EXCLUSIVE_TAP_DELAY_MS = 300
