import { useEffect } from 'react'
import { type ViewSpec } from 'nitro-ui-renderer'
import { applyHapticFeedback } from '../../../utils/haptics'
import { usePressable } from '../../../theme/pressable'
import { type FontSizeToken } from '../../../theme/tokens'
import { applyTranslateX, useAnimatedValue } from './Animated'
import JText from '../components/text'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface SwitchWithLabelProps {
	onCheckedChange: (value: boolean) => void
	size: FontSizeToken
	checked: boolean
	/**
	 * Optional. When omitted (or empty), the separator and label are hidden so
	 * the switch can stand alone — callers that lay out their own labels (e.g.
	 * via a settings row) don't end up with a blank trailing label or extra
	 * spacing.
	 */
	label?: string
	width?: number | undefined
	testID?: string
}

const SWITCH_TRACK_HEIGHT_PX: Record<string, number> = {
	'1': 20,
	'2': 24,
	'3': 28,
	'4': 32,
	'5': 36,
	'6': 40,
	'7': 44,
	'8': 48,
	'9': 52,
	'10': 56,
}
const DEFAULT_TRACK_HEIGHT_PX = 24
const THUMB_INSET_PX = 2
const TRACK_ASPECT = 1.8
const QUICK_SPRING = { damping: 20, mass: 1.2, stiffness: 250 }

export function SwitchWithLabel(props: SwitchWithLabelProps) {
	const { label, checked } = props

	const trackHeight = SWITCH_TRACK_HEIGHT_PX[props.size.toString()] ?? DEFAULT_TRACK_HEIGHT_PX
	const trackWidth = trackHeight * TRACK_ASPECT
	const thumbSize = trackHeight - THUMB_INSET_PX * 2
	const travel = trackWidth - thumbSize - THUMB_INSET_PX * 2

	const thumbX = useAnimatedValue(checked ? travel : 0)
	const bindThumb = (view: ViewSpec | null) =>
		view ? thumbX.bind(view, applyTranslateX) : undefined

	useEffect(() => {
		thumbX.spring(checked ? travel : 0, QUICK_SPRING)
	}, [checked, travel, thumbX])

	const handleCheckedChange = (value: boolean) => {
		applyHapticFeedback('info')
		props.onCheckedChange(value)
	}

	const pressable = usePressable({ onPress: () => handleCheckedChange(!checked) })

	return (
		<View layout={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
			<View
				layout={{ width: trackWidth, height: trackHeight, padding: THUMB_INSET_PX }}
				style={[
					themed.background(checked ? 'success' : 'borderColor'),
					{ cornerRadius: trackHeight / 2 },
				]}
				gestureRecognizers={pressable}
				testID={props.testID}>
				<View
					ref={bindThumb}
					layout={{ width: thumbSize, height: thumbSize }}
					style={[themed.background('color'), { cornerRadius: thumbSize / 2 }]}
				/>
			</View>
			{label ? <JText fontSize={props.size}>{label}</JText> : null}
		</View>
	)
}
