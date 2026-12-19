import { useEffect } from 'react'
import { usePressable } from '../../theme/pressable'
import { SCROLL_RESET_DELAY } from './config'
import type { UseResetScrollParams, UseLyricLineTapGestureParams } from './types'

/**
 * Hook to resume auto scroll after a delay following each current lyric change.
 */
export const useResetScroll = ({ currentLyricIndex, onReset }: UseResetScrollParams): void => {
	useEffect(() => {
		const timer = setTimeout(onReset, SCROLL_RESET_DELAY)

		return () => clearTimeout(timer)
	}, [currentLyricIndex])
}

export const useLyricLineTapGesture = ({ onPress, item, index }: UseLyricLineTapGestureParams) =>
	usePressable({ onPress: () => onPress(item.startTime, index) })
