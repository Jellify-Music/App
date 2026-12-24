import { useTranslation } from 'react-i18next'
import TracklistHeader from '../../Global/components/tracklist-header'
import Input from '../../Global/utils/Input'
import { usePlaylistContext } from '../../../providers/Playlist'

export default function PlaylistTracklistHeader(): React.JSX.Element {
	const { t } = useTranslation()

	const { playlist, playlistTracks, editing, newName, setNewName } = usePlaylistContext()

	return (
		<TracklistHeader
			item={playlist}
			title={newName ?? t('placeholders.untitledPlaylist')}
			runTimeTicks={playlist.RunTimeTicks}
			tracks={playlistTracks ?? []}
			queue={playlist}
			editor={
				editing ? (
					<Input
						value={newName}
						onChangeText={setNewName}
						placeholder={t('playlist.namePlaceholder')}
						textAlign='center'
						fontSize='8'
						fontWeight='6'
						clearButtonMode='while-editing'
						marginHorizontal={18}
					/>
				) : undefined
			}
		/>
	)
}
