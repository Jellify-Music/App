import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import { InstantMixButton } from '../../Global/components/instant-mix-button'
import Icon from '../../Global/components/icon'
import ItemImage from '../../Global/components/image'
import JText from '../../Global/components/text'
import Button from '../../Global/utils/button'
import Input from '../../Global/utils/Input'
import { RunTimeTicks } from '../../Global/utils/time-codes'
import { fadeInDown } from '../../Global/utils/Animated'
import { loadNewQueue } from '../../../player/queuing'
import { usePlaylistContext } from '../../../providers/Playlist'
import { lineBoxMetrics, spaceTokens } from '../../../theme/tokens'

const enterFadeInDown = (view: ViewSpec | null) => {
	if (view) fadeInDown(view)
}

export default function PlaylistTracklistHeader(): React.JSX.Element {
	const { t } = useTranslation()

	const { playlist, playlistTracks, editing, newName, setNewName } = usePlaylistContext()

	return (
		<View
			layout={{
				paddingTop: spaceTokens['1'],
				margin: spaceTokens['2'],
				gap: spaceTokens['2'],
			}}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'center',
					padding: spaceTokens['2'],
				}}>
				<ItemImage item={playlist} width='15' height='15' elevate />
			</View>

			{editing ? (
				<View ref={enterFadeInDown}>
					{/* Upstream centres the name; NitroUI TextInput has no textAlign (#456) */}
					<Input
						value={newName}
						onChangeText={setNewName}
						placeholder={t('playlist.namePlaceholder')}
						fontSize='8'
						fontWeight='6'
						clearButtonMode='while-editing'
						marginHorizontal='4'
					/>
				</View>
			) : (
				<View ref={enterFadeInDown}>
					<View layout={{ alignItems: 'center', gap: spaceTokens['2'] }}>
						<JText
							fontSize={22}
							{...lineBoxMetrics(22, 26)}
							fontWeight={600}
							textAlign='center'
							numberOfLines={5}>
							{newName ?? t('placeholders.untitledPlaylist')}
						</JText>

						<RunTimeTicks>{playlist.RunTimeTicks}</RunTimeTicks>
					</View>
				</View>
			)}

			{!editing ? (
				<View ref={enterFadeInDown}>
					<PlaylistHeaderControls
						editing={editing}
						playlist={playlist}
						playlistTracks={playlistTracks ?? []}
					/>
				</View>
			) : (
				<View layout={{ width: spaceTokens['6'], height: spaceTokens['6'] }} />
			)}
		</View>
	)
}

function PlaylistHeaderControls({
	playlist,
	playlistTracks,
}: {
	editing: boolean
	playlist: BaseItemDto
	playlistTracks: BaseItemDto[]
}): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const playPlaylist = async (shuffled: boolean = false) => {
		if (!playlistTracks || playlistTracks.length === 0) return

		await loadNewQueue({
			track: playlistTracks[0],
			index: 0,
			tracklist: playlistTracks,
			queue: playlist,
			shuffled,
			startPlayback: true,
		})
	}

	return (
		<View layout={{ flexDirection: 'row', justifyContent: 'center', gap: spaceTokens['2'] }}>
			<Button
				layout={{ flex: 1 }}
				backgroundColor='primary'
				onPress={async () => await playPlaylist(false)}
				icon={<Icon name='play' color='background' size='7' />}>
				<JText fontSize='2' fontWeight='6' color='background'>
					{t('common.play')}
				</JText>
			</Button>

			<Button
				layout={{ flex: 1 }}
				borderColor='primary'
				borderWidth='1'
				onPress={async () => await playPlaylist(true)}
				icon={<Icon name='shuffle' color='primary' size='7' />}>
				<JText fontSize='2' fontWeight='6' color='primary'>
					{t('common.shuffle')}
				</JText>
			</Button>

			<InstantMixButton item={playlist} navigation={navigation} />
		</View>
	)
}
