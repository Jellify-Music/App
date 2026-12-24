import { Animated, fadeIn, transitions } from 'app-animations'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useAddToPlaylist, useRemoveFromPlaylist } from '../../../api/mutations/playlist'
import { usePlaylistTracks } from '../../../api/queries/playlist'
import Icon from '../../Global/components/icon'
import ItemImage from '../../Global/components/image'
import Spinner from '../../Global/components/spinner'
import JText from '../../Global/components/text'
import { Ticker } from '../../Global/components/ticker'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'

/**
 * Props for the AddToPlaylistRow component
 */
interface AddToPlaylistRowProps {
	playlist: BaseItemDto
	tracks: BaseItemDto[]
}

/**
 * Renders a row for the AddToPlaylist component, displaying the playlist and its tracks, along with an accessory indicating whether the tracks are in the playlist and the fetching status.
 *
 * @param param0 The props for the AddToPlaylistRow component, including the playlist and the list of tracks.
 *
 * @returns The JSX element representing a row in the AddToPlaylist component, displaying the playlist and its tracks.
 */
export default function AddToPlaylistRow({
	playlist,
	tracks,
}: AddToPlaylistRowProps): React.JSX.Element {
	const { t } = useTranslation()

	// The list is virtualized, so rows only mount (and fetch) when near the viewport
	const { data: playlistTracks, isPending: fetchingPlaylistTracks } = usePlaylistTracks(playlist)

	const { mutate: addToPlaylist, isPending: addingToPlaylist } = useAddToPlaylist(playlist)
	const { mutate: removeFromPlaylist, isPending: removingFromPlaylist } =
		useRemoveFromPlaylist(playlist)

	const isInPlaylist =
		tracks.filter((track) =>
			playlistTracks?.map((playlistTrack) => playlistTrack.Id).includes(track.Id!),
		).length > 0

	const onPress = () =>
		isInPlaylist
			? removeFromPlaylist({
					tracks,
					playlist,
				})
			: addToPlaylist({
					tracks,
					playlist,
				})

	const pressable = usePressable({ onPress, opacity: 0.6, spring: transitions.quick })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 7,
				marginVertical: 7,
			}}
			gestureRecognizers={pressable}>
			<ItemImage
				item={playlist}
				height={'4'}
				width={'4'}
				imageOptions={{ maxWidth: 140, maxHeight: 140, quality: 90 }}
				elevate
			/>

			<View layout={{ alignItems: 'flex-start', flex: 1 }}>
				<Ticker>
					<JText
						fontWeight='6'
						fontSize='3'
						numberOfLines={1}
						{...sizableTextMetrics('3')}>
						{playlist.Name ?? t('placeholders.untitledPlaylist')}
					</JText>
				</Ticker>

				<JText
					color={'borderColor'}
					fontSize='2'
					{...sizableTextMetrics('2')}>{`${playlistTracks?.length ?? 0} tracks`}</JText>
			</View>

			<AddToPlaylistRowEndAccessory
				isInPlaylist={isInPlaylist}
				isFetching={fetchingPlaylistTracks || addingToPlaylist || removingFromPlaylist}
			/>
		</View>
	)
}

interface AddToPlaylistRowEndAccessoryProps {
	isInPlaylist: boolean
	isFetching: boolean
}

function AddToPlaylistRowEndAccessory({
	isInPlaylist,
	isFetching,
}: AddToPlaylistRowEndAccessoryProps): React.JSX.Element {
	const iconName = isInPlaylist ? 'check-circle-outline' : 'circle-outline'
	const iconColor = isInPlaylist ? 'success' : 'borderColor'
	return (
		<View>
			{isFetching ? (
				<Spinner color='primary' />
			) : (
				<Animated.View {...fadeIn} transition={transitions.bouncy}>
					<Icon name={iconName} color={iconColor} />
				</Animated.View>
			)}
		</View>
	)
}
