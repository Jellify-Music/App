import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { removeFromPlaylist } from '../../../../api/mutations/playlist/utils/playlists'
import { invalidatePlaylistTracks } from '../../../../api/queries/playlist/cache'
import { closeContextSheet } from '../../../../stores/context'
import { applyHapticFeedback } from '../../../../utils/haptics'
import { handleError } from '../../../../utils/errors'
import { LoggingContext } from '../../../../utils/logging'
import ContextMenuRow from '..'
import type { ContextMenuRowImageProp } from '../types'
import type { RemoveFromPlaylistRowProps } from './types'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'playlist-remove',
	color: 'warning',
}

export default function RemoveFromPlaylistRow({
	track,
	playlist,
}: RemoveFromPlaylistRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const { mutate: removeTrack, isPending } = useMutation({
		mutationFn: () => removeFromPlaylist([track], playlist),
		onSuccess: () => {
			applyHapticFeedback('success')
			invalidatePlaylistTracks(playlist)
			closeContextSheet()
		},
		onError: (error) => {
			handleError(error, LoggingContext.Playlist, 'removeFromPlaylist')
		},
	})

	return (
		<ContextMenuRow
			onPress={() => removeTrack()}
			disabled={isPending}
			imageProp={IMAGE_PROP}
			label={t('context.removeFromPlaylist')}
		/>
	)
}
