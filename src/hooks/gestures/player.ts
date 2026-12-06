import { applyHapticFeedback } from '../../utils/haptics'
import { useCurrentTrackItemDto } from '../../stores/player/queue'
import { previous, skip } from '../../player/controls'
import { togglePlayback } from '../../player/controls/playback'
import { useToggleFavorite } from '../../api/mutations/favorite/toggle'
import { useExclusiveGestures, usePanGesture, useTapGesture } from '.'

// Horizontal movement has to clearly dominate so vertical swipes to the queue or sheet dismissals don't trigger a skip
const SWIPE_ACTIVE_OFFSET_X = 20
const SWIPE_FAIL_OFFSET_Y = 10
const SWIPE_MAX_TRANSLATION_Y = 30
const SWIPE_DOMINANCE_RATIO = 2
const SWIPE_DISTANCE_THRESHOLD = 120
const SWIPE_FLING_MIN_DISTANCE = 40
const SWIPE_FLING_MIN_VELOCITY = 800

const DOUBLE_TAP_NUMBER_OF_TAPS = 2

export const isHorizontalSwipe = (
	translationX: number,
	translationY: number,
	velocityX: number,
	velocityY: number,
) => {
	const absX = Math.abs(translationX)
	const absY = Math.abs(translationY)

	if (absY > SWIPE_MAX_TRANSLATION_Y || absX < absY * SWIPE_DOMINANCE_RATIO) return false

	if (absX > SWIPE_DISTANCE_THRESHOLD) return true

	// Flings need some distance and a mostly-horizontal velocity, not just speed
	return (
		absX > SWIPE_FLING_MIN_DISTANCE &&
		Math.abs(velocityX) > SWIPE_FLING_MIN_VELOCITY &&
		Math.abs(velocityX) > Math.abs(velocityY) * SWIPE_DOMINANCE_RATIO
	)
}

export const useAlbumCoverGesture = () => {
	const currentTrack = useCurrentTrackItemDto()

	const { toggleFavorite } = useToggleFavorite(currentTrack!)

	const swipeGesture = usePanGesture({
		activeOffsetX: [-SWIPE_ACTIVE_OFFSET_X, SWIPE_ACTIVE_OFFSET_X],
		failOffsetY: [-SWIPE_FAIL_OFFSET_Y, SWIPE_FAIL_OFFSET_Y],
		onDeactivate: (e) => {
			if (e.canceled) return
			if (!isHorizontalSwipe(e.translationX, e.translationY, e.velocityX, e.velocityY)) return
			applyHapticFeedback('info')
			if (e.translationX > 0) previous()
			else skip(undefined)
		},
	})

	const tapGesture = useTapGesture({
		onFinalize: async (e) => {
			if (!e.canceled) await togglePlayback()
		},
	})

	const doubleTapGesture = useTapGesture({
		numberOfTaps: DOUBLE_TAP_NUMBER_OF_TAPS,
		onFinalize: async (e) => {
			if (!e.canceled) await toggleFavorite({ item: currentTrack! })
		},
	})

	return useExclusiveGestures(swipeGesture, doubleTapGesture, tapGesture)
}
