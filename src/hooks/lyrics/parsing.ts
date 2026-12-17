import { useState, useEffect } from 'react'
import { isEmpty } from 'lodash'
import type { LyricDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { ParsedLyricLine } from '../../types/Lyrics'

const TICKS_PER_SECOND = 10000000

/**
 * Converts lyrics from 100ns ticks to seconds, dropping empty lines and sorting by time.
 */
export const parseLyrics = (lyrics: LyricDto['Lyrics'] | undefined): ParsedLyricLine[] =>
	!lyrics
		? []
		: lyrics
				.filter(({ Text }) => !isEmpty(Text))
				.map(({ Text, Start }, index) => ({
					text: Text!,
					startTime: Start! / TICKS_PER_SECOND,
					index,
				}))
				.sort((a, b) => a.startTime - b.startTime)

/**
 * Binary search for the last line whose start time is at or before the position, or -1.
 */
export const findCurrentLineIndex = (
	startTimes: readonly number[],
	position: number | null | undefined,
): number => {
	if (position === null || position === undefined || startTimes.length === 0) return -1

	let low = 0
	let high = startTimes.length - 1
	let found = -1

	while (low <= high) {
		const mid = Math.floor((low + high) / 2)
		if (position >= startTimes[mid]!) {
			found = mid
			low = mid + 1
		} else {
			high = mid - 1
		}
	}

	return found
}

export const useShowNoLyricsMessage = (parsedLyrics: ParsedLyricLine[]) => {
	const [showNoLyricsMessage, setShowNoLyricsMessage] = useState(false)

	useEffect(() => {
		if (parsedLyrics.length > 0) {
			setShowNoLyricsMessage(false)
			return
		}
		const timer = setTimeout(() => setShowNoLyricsMessage(true), 2000)

		return () => clearTimeout(timer)
	}, [parsedLyrics.length])

	return showNoLyricsMessage
}
