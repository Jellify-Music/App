import React from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { EventHandler } from '../../../../types/Events'
import { QueuingType } from '../../../../enums/queuing-type'
import type { Queue } from '../../../../services/types/queue-item'
import { networkStatusTypes } from '../../../Network/internetConnectionWatcher'
import { useNetworkStatus } from '../../../../stores/network'
import type { StackNavigation } from '../../../../screens/types'
import SwipeableRow from '../SwipeableRow'
import { useSwipeSettingsStore } from '../../../../stores/settings/gestures'
import { buildSwipeConfig } from '../../utils/swipe-actions'
import { useIsFavorite } from '../../../../api/queries/user-data'
import { useCurrentTrackId } from '../../../../stores/player/queue'
import { useQueryClient } from '@tanstack/react-query'
import { addFavoriteOptions, removeFavoriteOptions } from '../../../../api/mutations/favorite'
import { useHideRunTimesSetting } from '../../../../stores/settings/app'
import TrackRowContent from './content'
import { useIsDownloaded } from '../../../../hooks/downloads'
import { addToQueue, loadNewQueue } from '../../../../player/queuing'
import { useTranslation } from 'react-i18next'
import { openContextSheet } from '../../../../stores/context'
import { openAddToPlaylistSheet } from '../../../../stores/add-to-playlist'
import { RunTimeTicks } from '../../utils/time-codes'
import { getTrackSubtitle, getTrackTextColor } from './utils'

export interface TrackProps {
	track: BaseItemDto
	navigation?: StackNavigation | undefined
	tracklist?: BaseItemDto[] | undefined
	index: number
	queue: Queue
	playlist?: BaseItemDto
	showArtwork?: boolean | undefined
	onPress?: EventHandler
	onLongPress?: EventHandler
	isNested?: boolean | undefined
	testID?: string | undefined
	editing?: boolean | undefined
	sortingByAlbum?: boolean | undefined
	sortingByReleasedDate?: boolean | undefined
	sortingByPlayCount?: boolean | undefined
}

const RUNTIME_LAYOUT = { minWidth: 34, alignSelf: 'center' } as const

export default function Track({
	track,
	navigation,
	tracklist,
	index,
	queue,
	playlist,
	showArtwork,
	onPress,
	onLongPress,
	testID,
	isNested,
	editing,
	sortingByAlbum,
	sortingByReleasedDate,
	sortingByPlayCount,
}: TrackProps): React.JSX.Element {
	const { t } = useTranslation()

	const [hideRunTimes] = useHideRunTimesSetting()

	const currentTrackId = useCurrentTrackId()
	const [networkStatus] = useNetworkStatus()

	const isDownloaded = useIsDownloaded(track.Id)

	const queryClient = useQueryClient()
	const { data: isFavoriteTrack } = useIsFavorite(track)
	const leftSettings = useSwipeSettingsStore((s) => s.left)
	const rightSettings = useSwipeSettingsStore((s) => s.right)

	const isPlaying = currentTrackId === track.Id

	const isOffline = networkStatus === networkStatusTypes.DISCONNECTED

	const memoizedTracklist = tracklist ?? []

	const handlePress = async () => {
		if (onPress) {
			await onPress()
		} else {
			await loadNewQueue({
				track,
				index,
				tracklist: memoizedTracklist,
				queue,
				startPlayback: true,
			})
		}
	}

	const handleLongPress = () => {
		if (onLongPress) {
			onLongPress()
		} else {
			openContextSheet({
				item: track,
				navigation,
				...(playlist && { playlist }),
			})
		}
	}

	const handleIconPress = () => {
		openContextSheet({
			item: track,
			navigation,
			...(playlist && { playlist }),
		})
	}

	const textColor = getTrackTextColor({ isPlaying, isOffline, isDownloaded })

	const artistsText = getTrackSubtitle(track, {
		sortingByAlbum,
		sortingByReleasedDate,
		sortingByPlayCount,
	})

	const trackName = track.Name ?? t('placeholders.untitledTrack')

	const indexNumber = track.IndexNumber?.toString() ?? ''

	const swipeHandlers = {
		addToQueue: async () => {
			console.info('Running add to queue swipe action')
			await addToQueue({
				tracks: [track],
				queuingType: QueuingType.PlayLater,
			})
		},
		toggleFavorite: () => {
			console.info(`Running ${isFavoriteTrack ? 'Remove' : 'Add'} favorite swipe action`)
			queryClient
				.getMutationCache()
				.build(queryClient, isFavoriteTrack ? removeFavoriteOptions : addFavoriteOptions)
				.execute({ item: track })
				.catch(() => {})
		},
		addToPlaylist: () => {
			console.info('Running add to playlist swipe handler')
			openAddToPlaylistSheet({ tracks: [track] })
		},
		playNext: async () => {
			console.info('Running play next swipe action')
			await addToQueue({
				tracks: [track],
				queuingType: QueuingType.PlayNext,
			})
		},
	}

	const swipeConfig = buildSwipeConfig({
		left: leftSettings,
		right: rightSettings,
		handlers: swipeHandlers,
	})

	const runtimeComponent = hideRunTimes ? null : (
		<RunTimeTicks textAlign='end' layout={RUNTIME_LAYOUT}>
			{track.RunTimeTicks}
		</RunTimeTicks>
	)

	const content = (
		<TrackRowContent
			track={track}
			showArtwork={showArtwork}
			textColor={textColor}
			indexNumber={indexNumber}
			trackName={trackName}
			artistsText={artistsText}
			runtimeComponent={runtimeComponent}
			editing={editing}
			isFavorite={isFavoriteTrack}
			isDownloaded={isDownloaded}
			handleIconPress={handleIconPress}
			onPress={isNested ? onPress : undefined}
			testID={testID}
		/>
	)

	if (isNested || editing) return content

	return (
		<SwipeableRow
			id={track.Id}
			disabled={isNested || (isOffline && !isDownloaded)}
			{...swipeConfig}
			onLongPress={handleLongPress}
			onPress={handlePress}>
			{content}
		</SwipeableRow>
	)
}
