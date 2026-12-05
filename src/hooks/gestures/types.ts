import type {
	LongPressGestureRecognizer,
	PanGestureRecognizer,
	TapGestureRecognizer,
	ViewSpec,
} from 'nitro-ui-renderer'
import type { MaterialDesignIconsIconName } from '../../components/Global/components/icon'
import type { EventHandler } from '../../types/Events'
import type { ThemeKey } from '../../theme/resolve'
import type { GestureGroup, GestureLeaf } from './arbiter'

export type GestureEvent = {
	translationX: number
	translationY: number
	velocityX: number
	velocityY: number
	/** Touch location in the attached view, in points. */
	x: number
	y: number
	view?: ViewSpec
}

export type FinalizeEvent = GestureEvent & { canceled: boolean }

export type Gesture = {
	recognizers: (PanGestureRecognizer | LongPressGestureRecognizer | TapGestureRecognizer)[]
	node: GestureGroup | GestureLeaf
}

export const EXCLUSIVE_TAP_DELAY_MS = 300

export type SwipeAction = {
	label: string
	icon: MaterialDesignIconsIconName
	color: ThemeKey
	onTrigger: EventHandler
}

export type QuickAction = {
	label: string
	icon: MaterialDesignIconsIconName
	color: ThemeKey
	onPress: EventHandler
}
