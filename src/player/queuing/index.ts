import type { QueueMutation } from '../interfaces'
import { TrackPlayer } from 'nitro-ui-player'
import { applyHapticFeedback } from '../../utils/haptics'
import loadQueue from './load'

export const loadNewQueue = async (variables: QueueMutation) => {
	applyHapticFeedback('info')

	await loadQueue({ ...variables })

	if (variables.startPlayback) {
		await TrackPlayer.play()
	}
}
