import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useAddToPlaylist } from '../../../api/mutations/playlist'
import { usePlaylistTracks } from '../../../api/queries/playlist'
import { usePlaylistSuggestions } from '../../../api/queries/playlist-suggestions'
import { pickSuggestions } from '../../../api/queries/playlist-suggestions/filter'
import { usePlaylistContext } from '../../../providers/Playlist'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import Icon, { ICON_HIT_SLOP } from '../../Global/components/icon'
import Spinner from '../../Global/components/spinner'
import JText from '../../Global/components/text'
import Track from '../../Global/components/Track'

const SHOWN_SUGGESTIONS = 5

/**
 * Tracks that sound like the playlist, listed under it while it's being edited.
 * Adding one saves it to the playlist straight away.
 */
export default function SuggestedTracks(): React.JSX.Element {
	const { t } = useTranslation()

	const { playlist, playlistTracks } = usePlaylistContext()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const { data: savedTracks } = usePlaylistTracks(playlist)

	const { data: suggestions, isFetching, isError, refetch } = usePlaylistSuggestions(playlist)

	const { mutate: addToPlaylist, isPending: isAdding } = useAddToPlaylist(playlist)

	// A track removed but not yet saved is still on the server, so exclude both lists
	const shown = pickSuggestions(
		suggestions ?? [],
		[...(savedTracks ?? []), ...playlistTracks],
		SHOWN_SUGGESTIONS,
	)

	const onAdd = (track: BaseItemDto) => {
		if (!isAdding) addToPlaylist({ playlist, tracks: [track] })
	}

	const message = isError
		? t('playlist.suggestionsError')
		: shown.length === 0
			? t('playlist.noSuggestions')
			: undefined

	return (
		<View layout={{ paddingTop: 18, gap: 4 }}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					gap: 7,
					paddingHorizontal: 7,
				}}>
				<JText fontSize='6' fontWeight='6'>
					{t('playlist.suggestedTracks')}
				</JText>

				{isFetching ? (
					<Spinner color='primary' />
				) : (
					<Icon
						name='refresh'
						size='7'
						accessibilityLabel={t('playlist.refreshSuggestions')}
						onPress={() => void refetch()}
					/>
				)}
			</View>

			{shown.map((track, index) => (
				<View
					key={track.Id}
					layout={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7 }}>
					<View layout={{ flex: 1 }}>
						<Track
							navigation={navigation}
							track={track}
							tracklist={shown}
							index={index}
							queue={playlist}
							showArtwork
							editing
						/>
					</View>

					<Icon
						size='7'
						name='plus-circle-outline'
						color='primary'
						accessibilityLabel={t('playlist.addSuggestion', { name: track.Name })}
						onPress={() => onAdd(track)}
						layout={{ marginLeft: 7 - ICON_HIT_SLOP, flexShrink: 1 }}
					/>
				</View>
			))}

			{message && !isFetching && (
				<JText color='borderColor' textAlign='center' layout={{ padding: 7 }}>
					{message}
				</JText>
			)}
		</View>
	)
}
