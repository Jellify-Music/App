import type { ParsedLyricLine } from '../../types/Lyrics'

export type UseResetScrollParams = {
	currentLyricIndex: number
	onReset: () => void
}

export type LyricLineTapGestureHandler = (startTime: number, index: number) => void

export type UseLyricLineTapGestureParams = {
	onPress: LyricLineTapGestureHandler
	item: ParsedLyricLine
	index: number
}
