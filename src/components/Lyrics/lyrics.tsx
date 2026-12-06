import React, { useEffect, useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useProgress } from '../../player'
import useRawLyrics from '../../api/queries/lyrics'
import { useCurrentTrack } from '../../stores/player/queue'
import seekTo from '../../player/controls/seek'
import { applyHapticFeedback } from '../../utils/haptics'
import type { ParsedLyricLine } from '../../types/Lyrics'
import LyricLineItem from './components/line-item'
import { LineIndex } from './line-index'
import {
	findCurrentLineIndex,
	parseLyrics,
	useShowNoLyricsMessage,
} from '../../hooks/lyrics/parsing'
import { useResetScroll } from '../../hooks/lyrics/scrolling'
import RecycledList, { type RecycledListRef } from '../Global/components/Lists/recycled-list'
import JText from '../Global/components/text'
import { LyricKeyExtractor } from '../../utils/parsing/key-extractor'
import { getTokenValue } from '../../theme/helpers'

const MOMENTUM_IDLE_MS = 150

export default function Lyrics(): React.JSX.Element {
	const { t } = useTranslation()

	const { data: lyrics } = useRawLyrics()
	const nowPlaying = useCurrentTrack()
	const { position } = useProgress()

	const lyricsListRef = useRef<RecycledListRef>(null)
	const isInitialMountRef = useRef(true)
	const [currentLineIndex] = useState(() => new LineIndex())
	const isUserScrolling = useRef(false)
	const isDragging = useRef(false)
	const momentumTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
	const seekResumeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

	const parsedLyrics = parseLyrics(lyrics)

	const lyricStartTimes = parsedLyrics.map((line) => line.startTime)

	const showNoLyricsMessage = useShowNoLyricsMessage(parsedLyrics)

	const manuallySelectedIndex = useRef(-1)
	const manualSelectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

	const currentLyricIndex = findCurrentLineIndex(lyricStartTimes, position)

	const hasLines = parsedLyrics.length > 0

	useEffect(() => {
		if (!hasLines) return
		if (currentLyricIndex >= 0) {
			lyricsListRef.current?.scrollToIndex({
				index: currentLyricIndex,
				animated: false,
				viewPosition: 0.5,
			})
		}
		currentLineIndex.set(currentLyricIndex)
	}, [hasLines])

	useEffect(() => {
		if (manuallySelectedIndex.current === -1) {
			currentLineIndex.spring(currentLyricIndex)
		}

		if (!lyricsListRef.current) return

		if (isInitialMountRef.current) {
			isInitialMountRef.current = false
			return
		}

		if (
			currentLyricIndex < 0 ||
			currentLyricIndex >= parsedLyrics.length ||
			isUserScrolling.current
		) {
			return
		}

		lyricsListRef.current.scrollToIndex({
			index: currentLyricIndex,
			animated: true,
			viewPosition: 0.5,
		})
	}, [currentLyricIndex, parsedLyrics.length])

	const prevTrackIdRef = useRef<string | undefined>(undefined)
	useEffect(() => {
		const trackId = nowPlaying?.id
		if (prevTrackIdRef.current !== undefined && prevTrackIdRef.current !== trackId) {
			if (lyricsListRef.current && parsedLyrics.length) {
				lyricsListRef.current.scrollToOffset({ offset: 0, animated: false })
			}
			isInitialMountRef.current = true
		}
		prevTrackIdRef.current = trackId
	}, [nowPlaying?.id, parsedLyrics.length])

	useEffect(() => {
		if (
			manuallySelectedIndex.current !== -1 &&
			currentLyricIndex === manuallySelectedIndex.current
		) {
			manuallySelectedIndex.current = -1
			if (manualSelectTimeout.current) {
				clearTimeout(manualSelectTimeout.current)
				manualSelectTimeout.current = null
			}
		}
	}, [currentLyricIndex])

	const handleScrollBeginDrag = () => {
		isUserScrolling.current = true
		isDragging.current = true
	}

	const handleScroll = () => {
		if (!isDragging.current) return
		if (momentumTimeout.current) clearTimeout(momentumTimeout.current)
		momentumTimeout.current = setTimeout(() => {
			isDragging.current = false
			isUserScrolling.current = false
		}, MOMENTUM_IDLE_MS)
	}

	useResetScroll({
		currentLyricIndex,
		onReset: () => {
			isUserScrolling.current = false
		},
	})

	useEffect(() => {
		return () => {
			if (manualSelectTimeout.current) clearTimeout(manualSelectTimeout.current)
			if (momentumTimeout.current) clearTimeout(momentumTimeout.current)
			if (seekResumeTimeout.current) clearTimeout(seekResumeTimeout.current)
		}
	}, [])

	const scrollToLyric = (lyricIndex: number) => {
		if (lyricsListRef.current && lyricIndex >= 0 && lyricIndex < parsedLyrics.length) {
			lyricsListRef.current.scrollToIndex({
				index: lyricIndex,
				animated: true,
				viewPosition: 0.5,
			})
		}
	}

	const handleLyricPress = (startTime: number, lyricIndex: number) => {
		applyHapticFeedback('info')

		manuallySelectedIndex.current = lyricIndex
		currentLineIndex.timing(lyricIndex, { duration: 200 })

		scrollToLyric(lyricIndex)

		if (manualSelectTimeout.current) {
			clearTimeout(manualSelectTimeout.current)
		}

		manualSelectTimeout.current = setTimeout(() => {
			manuallySelectedIndex.current = -1
		}, 3000)

		seekTo(startTime)
		isUserScrolling.current = true
		if (seekResumeTimeout.current) clearTimeout(seekResumeTimeout.current)
		seekResumeTimeout.current = setTimeout(() => {
			isUserScrolling.current = false
		}, 1000)
	}

	const renderLyricItem = ({ item, index }: { item: ParsedLyricLine; index: number }) => (
		<LyricLineItem
			item={item}
			index={index}
			currentLineIndex={currentLineIndex}
			onPress={handleLyricPress}
		/>
	)

	return (
		<View layout={{ flex: 1 }}>
			{hasLines ? (
				<RecycledList
					ref={lyricsListRef}
					data={parsedLyrics}
					renderItem={renderLyricItem}
					keyExtractor={LyricKeyExtractor}
					estimatedItemSize={50}
					onScrollBeginDrag={handleScrollBeginDrag}
					onScroll={handleScroll}
					showsVerticalScrollIndicator={false}
					contentPadding={{
						top: getTokenValue('4')!,
						bottom: getTokenValue('4')!,
						left: getTokenValue('4')!,
						right: getTokenValue('4')!,
					}}
					layout={{ flex: 1 }}
				/>
			) : (
				<View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
					{showNoLyricsMessage && (
						<JText fontSize='3' textAlign='center'>
							{t('lyrics.none')}
						</JText>
					)}
				</View>
			)}
		</View>
	)
}
