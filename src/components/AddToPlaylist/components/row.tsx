import { useEffect } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useAddToPlaylist, useRemoveFromPlaylist } from '../../../api/mutations/playlist'
import { usePlaylistTracks } from '../../../api/queries/playlist'
import Icon from '../../Global/components/icon'
import ItemImage from '../../Global/components/image'
import Spinner from '../../Global/components/spinner'
import JText from '../../Global/components/text'
import { Ticker } from '../../Global/utils/Animated/text'
import { applyOpacity, useAnimatedValue, useBoundRef } from '../../Global/utils/Animated'
import type { SpringPreset } from '../../Global/utils/sheet'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

/** `quick` {duration: 220, bounce: 0.3} from `@tamagui/animation-helpers@3.3.3`, converted like `bouncy` in Card. */
const QUICK: SpringPreset = { duration: 0.23, dampingRatio: 0.7 }

/** `bouncy` {duration: 400, bounce: 0.5} from `@tamagui/animation-helpers@3.3.3`, converted like `bouncy` in Card. */
const BOUNCY: SpringPreset = { duration: 0.586, dampingRatio: 0.5 }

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

	const pressable = usePressable({ onPress, opacity: 0.6, spring: QUICK })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: spaceTokens['2'],
				marginVertical: spaceTokens['2'],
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
				<FadeIn>
					<Icon name={iconName} color={iconColor} />
				</FadeIn>
			)}
		</View>
	)
}

function FadeIn({ children }: { children: React.ReactNode }): React.JSX.Element {
	const opacity = useAnimatedValue(0)
	const ref = useBoundRef(opacity, applyOpacity)

	useEffect(() => {
		opacity.springFor(1, BOUNCY.duration, BOUNCY.dampingRatio)
	}, [opacity])

	return <View ref={ref}>{children}</View>
}
