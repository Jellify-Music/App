import type { AddToQueueMutation, QueueMutation } from '../interfaces'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import Toast from '../../components/Toast/toast-ref'
import { QueuingType } from '../../enums/queuing-type'
import { applyHapticFeedback } from '../../utils/haptics'
import playNextInQueue from './play-next'
import playLaterInQueue from './play-later'
import loadQueue from './load'
import { isNull } from 'lodash'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import i18n from '../../i18n'

export const loadNewQueue = async (variables: QueueMutation) => {
	applyHapticFeedback('info')

	await loadQueue({ ...variables })

	if (variables.startPlayback) {
		await TrackPlayer.play()
	}
}

export const addToQueue = async (variables: AddToQueueMutation) => {
	try {
		const actualQueue = await TrackPlayer.getActualQueue()
		const actualQueueIds = actualQueue.map((t) => t.id)
		const playlistId = await PlayerQueue.getCurrentPlaylistId()

		// With nothing queued there's no playlist to insert into,
		// so start a fresh queue from these tracks instead
		if (isNull(playlistId) || actualQueue.length === 0) {
			await loadNewQueue({
				track: variables.tracks[0],
				tracklist: variables.tracks,
				queue: 'Queue',
				startPlayback: true,
			})
		} else if (variables.queuingType === QueuingType.PlayNext) {
			// For PlayNext, pass all tracks so we can reorder existing ones
			await playNextInQueue(variables)
		} else {
			// For PlayLater, only add new tracks
			const tracksToAdd = variables.tracks.filter(
				(item) => !actualQueueIds.includes(item.Id!),
			)
			await playLaterInQueue({ ...variables, tracks: tracksToAdd })
		}

		applyHapticFeedback('success')
		Toast.show({
			text1:
				variables.queuingType === QueuingType.PlayNext
					? i18n.t('queue.playingNext')
					: i18n.t('queue.playingLater'),
			type: 'success',
		})
	} catch (error) {
		handleError(
			error,
			LoggingContext.Queue,
			variables.queuingType === QueuingType.PlayNext ? 'playNext' : 'playLater',
		)
	}
}
