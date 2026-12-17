import { networkStatusTypes } from '../../components/Network/network-status-types'
import { ensureDownloadedTracks } from '../../hooks/downloads/utils'
import { useNetworkStore } from '../../stores/network'
import { setPlaybackPosition } from '../../stores/player/playback'
import { usePlayerQueueStore, setNewQueue } from '../../stores/player/queue'
import { mapDtosToTracks } from '../../utils/mapping/item-to-track'
import resolveTrackUrls from '../../utils/fetching/track-media-info'
import { TrackPlayer, PlayerQueue } from 'nitro-ui-player'
import { filterTracksOnNetworkStatus, clearPlaylists } from '../utils/queue'
import { shuffleJellifyTracks } from '../utils/shuffle'
import type { QueueMutation } from '../interfaces'
import type { LoadQueueResult } from './types'
import uuid from 'react-native-uuid'

export default async function loadQueue({
	index = 0,
	tracklist,
	queue,
	shuffled = false,
}: QueueMutation): Promise<LoadQueueResult> {
	const pausing = TrackPlayer.pause()

	const networkStatus = useNetworkStore.getState().networkStatus ?? networkStatusTypes.ONLINE

	// Get the item at the start index
	const startingTrack = tracklist[index]

	const downloadedTracks = await ensureDownloadedTracks()

	const availableAudioItems = filterTracksOnNetworkStatus(
		networkStatus as networkStatusTypes,
		tracklist,
		downloadedTracks ?? [],
	)

	// Convert to JellifyTracks first
	let playlist = mapDtosToTracks(availableAudioItems, downloadedTracks)

	// Store the original unshuffled queue
	usePlayerQueueStore.getState().setUnshuffledQueue(playlist)

	// Handle if a shuffle was requested
	if (shuffled && playlist.length > 1) {
		const startingTrackId = startingTrack.Id
		const mappedStartingTrack = playlist.find((track) => track.id === startingTrackId)

		if (mappedStartingTrack) {
			const remainingTracks = playlist.filter((track) => track.id !== startingTrackId)
			const { shuffled: shuffledTracks } = shuffleJellifyTracks(remainingTracks)
			playlist = [mappedStartingTrack, ...shuffledTracks]
		} else {
			const { shuffled: shuffledTracks } = shuffleJellifyTracks(playlist)
			playlist = shuffledTracks
		}
	}

	const rawStartIndex = playlist.findIndex((item) => item.id === startingTrack.Id)
	const finalStartIndex = rawStartIndex >= 0 ? rawStartIndex : 0

	const isStreamedStart =
		rawStartIndex >= 0 &&
		!playlist[finalStartIndex].url &&
		!downloadedTracks?.some((track) => track.trackId === startingTrack.Id)

	const resolvingStart = isStreamedStart
		? resolveTrackUrls([playlist[finalStartIndex]], 'stream').catch(() => undefined)
		: undefined

	const clearing = clearPlaylists()

	const playlistId = await PlayerQueue.createPlaylist(uuid.v4(), undefined, undefined)

	const [resolvedStart] = (await resolvingStart) ?? []

	const tracks = resolvedStart?.url
		? playlist.map((track, i) => (i === finalStartIndex ? resolvedStart : track))
		: playlist

	await PlayerQueue.addTracksToPlaylist(playlistId, tracks)

	setNewQueue(tracks, queue, finalStartIndex, shuffled)
	setPlaybackPosition(0)

	await Promise.all([pausing, clearing])

	await PlayerQueue.loadPlaylist(playlistId, finalStartIndex)

	return {
		finalStartIndex,
		tracks,
	}
}
