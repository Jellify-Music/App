import { useMutation } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import { toast } from 'nitro-ui-toasts'
import { useNavigation } from 'nitro-ui-navigation'
import { refreshAndroidAutoLibrary } from '../../../services/auto/android-auto'
import { refreshCarPlayLibrary } from '../../../services/auto/carplay'
import type LibraryStackParamList from '../../../screens/Library/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import {
	addManyToPlaylist,
	createPlaylist,
	deletePlaylist,
	removeFromPlaylist,
	updatePlaylist,
} from './utils/playlists'
import {
	addUserPlaylist,
	appendPlaylistTracks,
	removeCachedPlaylist,
	removePlaylistTracks,
	setPlaylistTracks,
	updateCachedPlaylist,
} from '../../queries/playlist/cache'
import { getApi, getUser } from '../../../stores/auth/utils'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { applyHapticFeedback } from '../../../utils/haptics'
import { handleError } from '../../../utils/errors'
import { LoggingContext } from '../../../utils/logging'
import type {
	AddToPlaylistMutation,
	RemoveFromPlaylistMutation,
	UseUpdatePlaylistParams,
} from './types'
import i18n from '../../../i18n'

/**
 * Hook to create a new playlist
 *
 * @returns A mutation object for creating the playlist
 */
export const useAddPlaylist = () => {
	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	return useMutation({
		mutationFn: ({ name }: { name: string }) => createPlaylist(name),
		onSuccess: async (data: string, { name }: { name: string }) => {
			addUserPlaylist({
				Id: data,
				Name: name,
				CanDelete: true,
				Type: 'Playlist',
				DateCreated: new Date().toISOString(),
			})

			refreshAndroidAutoLibrary()
			refreshCarPlayLibrary('playlists')
			applyHapticFeedback('success')

			toast.show({
				title: i18n.t('playlist.created'),
				message: i18n.t('playlist.createdMessage', { name }),
				preset: 'success',
			})

			libraryStackNavigation.goBack()
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'createPlaylist')
		},
	})
}

/**
 * Hook to delete a playlist
 *
 * @returns A mutation object for deleting the playlist
 */
export const useDeletePlaylist = () => {
	return useMutation({
		mutationFn: (playlist: BaseItemDto) => {
			const api = getApi()
			return deletePlaylist(api, playlist.Id!)
		},
		onSuccess: async (data: void, playlist: BaseItemDto) => {
			removeCachedPlaylist(playlist.Id!)
			refreshAndroidAutoLibrary()
			refreshCarPlayLibrary('playlists')

			applyHapticFeedback('success')
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'deletePlaylist')
		},
	})
}

/**
 * Hook to delete a playlist after the user confirms it in a system alert
 *
 * @returns A function that asks to delete the playlist, deletes it if the user
 * confirms, and then calls `onDelete`
 */
export const useConfirmDeletePlaylist = () => {
	const { mutateAsync } = useDeletePlaylist()

	return (playlist: BaseItemDto, onDelete?: () => void) =>
		Alert.alert(
			i18n.t('playlist.deleteConfirm', {
				name: playlist.Name ?? i18n.t('placeholders.untitledPlaylist'),
			}),
			undefined,
			[
				{ text: i18n.t('common.cancel'), style: 'cancel' },
				{
					text: i18n.t('common.delete'),
					style: 'destructive',
					// The mutation reports its own errors
					onPress: () => void mutateAsync(playlist).then(onDelete, () => {}),
				},
			],
			{ cancelable: true },
		)
}

/**
 * Hook to update a playlist's tracks and name
 *
 * @param param0 The parameters for updating the playlist, including onSettled and onError handlers
 *
 * @returns A mutation object for updating the playlist
 */
export const useUpdatePlaylist = ({ onSettled, onError }: UseUpdatePlaylistParams) => {
	const api = getApi()

	return useMutation({
		mutationFn: ({
			playlist,
			tracks,
			newName,
		}: {
			playlist: BaseItemDto
			tracks: BaseItemDto[]
			newName: string
		}) => {
			return updatePlaylist(
				api,
				playlist.Id!,
				newName,
				tracks.map((track) => track.Id!),
			)
		},
		onSuccess: (_, { playlist, tracks, newName }) => {
			setPlaylistTracks(playlist, tracks)
			updateCachedPlaylist(playlist.Id!, { Name: newName })

			refreshAndroidAutoLibrary()
			refreshCarPlayLibrary('playlists')
			refreshCarPlayLibrary(`playlist:${playlist.Id}`)
			applyHapticFeedback('success')
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'updatePlaylist')
			onError?.()
		},
		onSettled: onSettled,
	})
}

/**
 * Hook to add tracks to a playlist
 *
 * @param playlist The playlist to add tracks to
 *
 * @returns A mutation object for adding tracks to the playlist
 *
 */
export const useAddToPlaylist = (playlist: BaseItemDto) =>
	useMutation({
		mutationFn: ({ playlist, tracks }: AddToPlaylistMutation) => {
			applyHapticFeedback('info')

			const api = getApi()
			const user = getUser()

			return addManyToPlaylist(api, user, tracks, playlist)
		},
		onSuccess: (_, { tracks }) => {
			applyHapticFeedback('success')

			appendPlaylistTracks(playlist, tracks)
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'addToPlaylist', {
				name: playlist.Name ?? i18n.t('placeholders.untitledPlaylist'),
			})
		},
	})

/**
 * Hook to remove tracks from a playlist
 *
 * @param playlist The playlist to remove tracks from
 *
 * @returns A mutation object for removing tracks from the playlist
 */
export const useRemoveFromPlaylist = (playlist: BaseItemDto) =>
	useMutation({
		mutationFn: ({ playlist, tracks }: RemoveFromPlaylistMutation) => {
			applyHapticFeedback('info')

			return removeFromPlaylist(tracks, playlist)
		},
		onSuccess: (_, { tracks }) => {
			applyHapticFeedback('success')

			removePlaylistTracks(playlist, tracks)
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'removeFromNamedPlaylist', {
				name: playlist.Name ?? i18n.t('placeholders.untitledPlaylist'),
			})
		},
	})
