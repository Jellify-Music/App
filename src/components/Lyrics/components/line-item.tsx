import React, { useLayoutEffect, useRef, type ComponentProps } from 'react'
import { processColor, type ViewSpec } from 'nitro-ui-renderer'
import type { ParsedLyricLine } from '../../../types/Lyrics'
import { useTheme } from '../../../theme/ThemeProvider'
import useFont from '../../../hooks/use-font'
import { useLyricLineTapGesture } from '../../../hooks/lyrics/scrolling'
import { Animated, interpolateColor, useAnimatedStyle, useAnimatedValueEvent } from 'app-animations'
import { Text } from 'unistyles'
import { shared, themed } from '../../../theme/styles'

interface LyricLineItemProps {
	item: ParsedLyricLine
	index: number
	currentLineIndex: Animated.Value
	onPress: (startTime: number, index: number) => void
}

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

const lerp = (progress: number, from: number, to: number) => from + (to - from) * progress

const TRANSPARENT = 0x00000000

export default function LyricLineItem({
	item,
	index,
	currentLineIndex,
	onPress,
}: LyricLineItemProps) {
	const theme = useTheme()

	const primaryColor = processColor(theme.color)
	const neutralColor = processColor(theme.color + '95')
	const highlightColor = processColor(theme.primary)
	const backgroundHighlight = processColor(theme.translucent || theme.primary + '15')

	const container = useAnimatedStyle(currentLineIndex, (value) => {
		const distance = Math.abs(value - index)
		const isPast = value > index
		const activeProgress = 1 - clamp01(distance)
		return {
			opacity:
				distance <= 1
					? lerp(distance, 1, 0.8)
					: lerp(clamp01(distance - 1), 0.8, isPast ? 0.4 : 0.6),
			scale: lerp(activeProgress, 1, 1.05),
			translateY: lerp(activeProgress, 0, -4),
		}
	})

	const highlight = useAnimatedStyle(currentLineIndex, (value) => {
		const activeProgress = 1 - clamp01(Math.abs(value - index))
		return {
			background: interpolateColor(
				activeProgress,
				[0, 1],
				[TRANSPARENT, backgroundHighlight],
			),
			cornerRadius: lerp(activeProgress, 8, 12),
		}
	})

	const applyText = (view: ViewSpec, value: number) => {
		const activeProgress = 1 - clamp01(Math.abs(value - index))
		const isPast = value > index
		;(view as ViewSpec & { color: number }).color = interpolateColor(
			activeProgress,
			[0, 1],
			[isPast ? neutralColor : primaryColor, highlightColor],
		)
	}

	const textView = useRef<ViewSpec | null>(null)

	// A Text's colour can't be animated, so it changes at once
	useAnimatedValueEvent(currentLineIndex, (to) => {
		if (textView.current) applyText(textView.current, to)
	})

	const textRef = ((view: ViewSpec | null) => {
		textView.current = view
		if (view) applyText(view, currentLineIndex.value)
	}) as unknown as ComponentProps<typeof Text>['ref']

	// Unistyles calls the ref before it writes the Text's own style on mount, which puts back the
	// style's colour, so the line's animated colour is applied again once the commit is done
	useLayoutEffect(() => {
		if (textView.current) applyText(textView.current, currentLineIndex.value)
	})

	const gestures = useLyricLineTapGesture({ onPress, item, index })

	const font = useFont(undefined)

	return (
		<Animated.View
			style={container}
			layout={{
				paddingVertical: 4,
				minHeight: 30,
				justifyContent: 'center',
				marginHorizontal: 12,
			}}>
			<Animated.View
				style={highlight}
				gestureRecognizers={gestures}
				layout={{ alignSelf: 'stretch', minWidth: 0, padding: 10 }}>
				<Text
					ref={textRef}
					// The base colour Unistyles writes on mount; without one the label falls back to black
					style={[shared.fontSize('4'), themed.text('color')]}
					font={font}
					letterSpacing={0}
					textAlign='start'>
					{item.text}
				</Text>
			</Animated.View>
		</Animated.View>
	)
}
