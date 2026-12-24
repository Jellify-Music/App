import { use, useEffect, useRef, useState, type RefObject } from 'react'
import { Platform } from 'nitro-ui-core'
import { BottomTabBarHeightContext } from 'nitro-ui-navigation'
import { type ViewRef } from 'nitro-ui-renderer'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import { applyHapticFeedback } from '../../../../utils/haptics'
import { useLongPressGesture, type GestureEvent } from '../../../../hooks/gestures'
import type { LibrarySectionListData } from '../../types'
import {
	applyOpacity,
	applyScale,
	applyTranslateY,
	useAnimatedValue,
	type Apply,
} from '../../utils/Animated'
import { VelocitySpring } from '../../utils/Animated/velocity-spring'
import type { SectionListRef } from '../Lists/section-list'
import JText from '../text'
import Spinner from '../spinner'
import onLetterPaginateQuery from './utils'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'

const alphabetAtoZ = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const alphabetZtoA = '#ZYXWVUTSRQPONMLKJIHGFEDCBA'.split('')

const PAN_ACTIVATION_DISTANCE = Platform.OS === 'ios' ? 10 : 8
const TAP_MAX_DURATION_MS = 500

/** Tamagui's group-less `getToken` reads the first token category, which is radius. */
const OVERLAY_OFFSET = 50
const OVERLAY_CORNER_RADIUS = 9

const applyOpacityAndScale: Apply = (view, value) => {
	applyOpacity(view, value)
	applyScale(view, value)
}

interface AZScrollerProps {
	sectionListRef: RefObject<SectionListRef | null>
	query: UseInfiniteQueryResult<LibrarySectionListData[], Error>
	alphabet?: string[]
	reverseOrder?: boolean
	/**
	 * Moves the query to the page that holds a letter, from a server-side letter index.
	 * Returns false when it cannot, and the list then pages forward to the letter instead.
	 */
	jumpToLetter?: (letter: string) => boolean
}

/**
 * A component that displays a list of hardcoded alphabet letters and a selected letter overlay
 * When a letter is selected, the overlay will be shown and the callback function will be called
 * with the selected letter
 *
 * @param reverseOrder - When true, display #, Z-A (for descending sort) instead of #, A-Z
 * @returns A component that displays a list of letters and a selected letter overlay
 */
export default function AZScroller({
	sectionListRef,
	query,
	alphabet: customAlphabet,
	reverseOrder,
	jumpToLetter,
}: AZScrollerProps) {
	const alphabetToUse = customAlphabet ?? (reverseOrder ? alphabetZtoA : alphabetAtoZ)

	const [operationPending, setOperationPending] = useState<boolean>(false)

	// The letter a jump is waiting to scroll to, once the page that holds it has loaded.
	const [pendingJump, setPendingJump] = useState<string | null>(null)

	const overlayOpacity = useAnimatedValue(0)

	const alphabetSelectorRef = useRef<ViewRef>(null)

	const overlayRef = useRef<ViewRef>(null)

	// Reanimated's withSpring keeps its velocity when the finger moves on; a native spring restarts from rest.
	const [gesturePositionY] = useState(
		() =>
			new VelocitySpring(
				0,
				(y) => {
					const overlay = overlayRef.current
					if (overlay) applyTranslateY(overlay, y)
				},
				{ mass: 4, damping: 120, stiffness: 1050 },
			),
	)

	// On iOS the tab bar and the mini player cover the bottom of the list, so the letters stop above them.
	const tabBarHeight = use(BottomTabBarHeightContext) ?? 0

	const alphabetSelectorHeight = useRef(0)

	const letterHeight = useRef(0)
	const selectedLetter = useRef('')

	const [overlayLetter, setOverlayLetter] = useState('')

	const touch = useRef({ x: 0, y: 0, startedAt: 0, panActive: false })

	useEffect(() => {
		const overlay = overlayRef.current
		if (!overlay) return
		const unbindOpacity = overlayOpacity.bind(overlay, applyOpacityAndScale)
		applyTranslateY(overlay, gesturePositionY.value)
		return () => {
			unbindOpacity()
			gesturePositionY.stop()
		}
	}, [overlayOpacity, gesturePositionY])

	const showOverlay = () => {
		if (overlayOpacity.value !== 1) overlayOpacity.spring(1)
	}

	const hideOverlay = () => {
		overlayOpacity.spring(0)
	}

	/**
	 * Sets the position of the overlay based on the y coordinate of the gesture
	 *
	 * The overlay will be positioned so that the center of the overlay is at the y coordinate of the gesture
	 * The y coordinate is clamped to the bounds of the alphabet selector to prevent the overlay from colliding
	 * with the top or bottom of the display
	 *
	 * @param y The relative y coordinate of the event
	 */
	const setOverlayPositionY = (y: number) => {
		gesturePositionY.springTo(
			Math.min(Math.max(25, y - 50), alphabetSelectorHeight.current - 125),
		)
	}

	const onLetterSelect = async (letter: string) => {
		await onLetterPaginateQuery(letter, query)
	}

	const scrollToLetter = (selectedLetter: string) => {
		if (query.data) {
			// Sections in the order the list shows them. A list that starts at a later page, or that
			// sorts accented names among plain ones, can have its '#' section anywhere.
			const titles = query.data.map((section) => section.title.toUpperCase())
			const exact = titles.indexOf(selectedLetter)
			const index =
				exact !== -1
					? exact
					: titles.findIndex(
							(title) =>
								title !== '#' &&
								(reverseOrder ? title < selectedLetter : title > selectedLetter),
						)

			if (index !== -1) {
				sectionListRef.current?.scrollToLocation({
					sectionIndex: index,
					itemIndex: 0,
					viewPosition: 0.1,
					// Not animated: a smooth scroll across hundreds of rows overshoots and hunts on Android.
					animated: false,
				})
			}
		}
	}

	const handleGestureBeginOrUpdate = (e: { y: number }) => {
		const relativeY = e.y
		setOverlayPositionY(relativeY)
		const index = Math.floor(relativeY / letterHeight.current)
		if (alphabetToUse[index]) {
			const letter = alphabetToUse[index]
			selectedLetter.current = letter
			setOverlayLetter(letter)
			showOverlay()
		}
	}

	// Scrolls once the list has rendered with the pages that hold the letter. A callback that runs
	// right after the pages load would still see the list data from when the letter was pressed.
	useEffect(() => {
		if (!pendingJump || query.isFetching) return
		// A page that failed to load leaves nothing to scroll to, but the overlay still has to go.
		const failed = query.isError
		if (!failed && (!query.data || query.isPlaceholderData)) return
		const letter = pendingJump
		setPendingJump(null)
		hideOverlay()
		setOperationPending(false)
		if (!failed) requestAnimationFrame(() => scrollToLetter(letter))
	}, [pendingJump, query.data, query.isPlaceholderData, query.isFetching, query.isError])

	const handleGestureEnd = () => {
		const letter = selectedLetter.current
		if (!letter) {
			hideOverlay()
			return
		}

		setOperationPending(true)
		if (jumpToLetter?.(letter)) {
			setPendingJump(letter)
		} else {
			// Without a server letter index, page forward until the letter has loaded.
			onLetterSelect(letter.toLowerCase()).finally(() => setPendingJump(letter))
		}
	}

	const handleLayout = () => {
		const height = alphabetSelectorRef.current?.getFrame().height ?? 0
		alphabetSelectorHeight.current = height
		letterHeight.current = height / alphabetToUse.length
	}

	const gesture = useLongPressGesture({
		minDuration: 0,
		maxDistance: Number.MAX_VALUE,
		onBegin: (e: GestureEvent) => {
			touch.current = { x: e.x, y: e.y, startedAt: Date.now(), panActive: false }
			handleLayout()
			handleGestureBeginOrUpdate(e)
		},
		onUpdate: (e: GestureEvent) => {
			const start = touch.current
			if (
				!start.panActive &&
				Math.hypot(e.x - start.x, e.y - start.y) < PAN_ACTIVATION_DISTANCE
			)
				return
			start.panActive = true
			handleGestureBeginOrUpdate(e)
		},
		onFinalize: ({ canceled }) => {
			const { panActive, startedAt } = touch.current
			if (panActive) handleGestureEnd()
			else if (!canceled && Date.now() - startedAt <= TAP_MAX_DURATION_MS) handleGestureEnd()
		},
	})

	const alphabetElements = alphabetToUse.map((letter) => (
		<JText
			layout={{ flex: 1 }}
			color='borderColor'
			fontSize='3'
			fontWeight='6'
			textAlign='center'
			key={letter}>
			{letter}
		</JText>
	))

	useEffect(() => {
		if (overlayLetter !== '') {
			applyHapticFeedback('info')
		}
	}, [overlayLetter])

	return (
		<View layout={{ paddingBottom: tabBarHeight }}>
			<View
				ref={alphabetSelectorRef}
				layout={{ minWidth: 28, maxWidth: 36, flex: 1 }}
				gestureRecognizers={gesture.recognizers}>
				{alphabetElements}
			</View>

			<View
				ref={overlayRef}
				isUserInteractionEnabled={false}
				layout={{
					position: 'absolute',
					top: 0,
					right: OVERLAY_OFFSET,
					width: 100,
					height: 100,
					justifyContent: 'center',
				}}
				style={[
					themed.background('primary'),
					{ cornerRadius: OVERLAY_CORNER_RADIUS, opacity: 0, scale: 0 },
				]}>
				{operationPending ? (
					<View layout={{ alignSelf: 'center' }}>
						<Spinner size='large' color='background' />
					</View>
				) : (
					<JText
						fontSize={OVERLAY_OFFSET}
						fontWeight='6'
						color='background'
						textAlign='center'>
						{overlayLetter}
					</JText>
				)}
			</View>
		</View>
	)
}
