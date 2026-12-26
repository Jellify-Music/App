import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { sumBy } from 'lodash'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import Icon from '../Global/components/icon'
import ItemImage from '../Global/components/image'
import JText from '../Global/components/text'
import Separator from '../Global/components/separator'
import { RunTimeTicks } from '../Global/utils/time-codes'
import Button from '../Global/utils/button'
import { InstantMixIconButton } from '../Global/components/instant-mix-button'
import { useAlbumDiscs } from '../../api/queries/album'
import { formatArtistName } from '../../utils/formatting/artist-names'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { loadNewQueue } from '../../player/queuing'
import { usePressable } from '../../theme/pressable'
import { lineBoxMetrics, sizableTextMetrics } from '../../theme/tokens'

/**
 * Renders a header for an Album's track list
 * @param album The {@link BaseItemDto} of the album to render the header for
 * @returns A React component
 */
export default function AlbumTrackListHeader({ album }: { album: BaseItemDto }): React.JSX.Element {
	const { t } = useTranslation()

	const { data: discs } = useAlbumDiscs(album)

	// Albums folded from recently played tracks may be missing their duration, or carry a track's
	const runTimeTicks =
		sumBy(
			discs?.flatMap((disc) => disc.data),
			(track) => track.RunTimeTicks ?? 0,
		) || album.RunTimeTicks

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const playAlbum = (shuffled: boolean = false) => {
		if (!discs || discs.length === 0) return

		const allTracks = discs.flatMap((disc) => disc.data) ?? []
		if (allTracks.length === 0) return

		loadNewQueue({
			track: allTracks[0],
			index: 0,
			tracklist: allTracks,
			queue: album,
			shuffled,
			startPlayback: true,
		})
	}

	const albumArtist = album.AlbumArtists?.[0]

	const artistPress = usePressable({
		onPress: albumArtist
			? () => navigation.navigate('Artist', { artist: albumArtist })
			: undefined,
		opacity: ICON_PRESS_STYLES.press,
	})

	return (
		<View layout={{ marginVertical: 7 }}>
			<View layout={{ flexDirection: 'row', justifyContent: 'center' }}>
				<ItemImage
					item={album}
					width='15'
					height='15'
					imageOptions={{
						maxHeight: 750,
						maxWidth: 750,
					}}
					elevate
				/>
			</View>

			<View
				layout={{
					marginTop: 7,
					justifyContent: 'center',
					gap: 7,
				}}>
				<JText
					fontSize={22}
					{...lineBoxMetrics(22, 26)}
					fontWeight={600}
					textAlign='center'
					numberOfLines={5}>
					{album.Name ?? t('placeholders.untitledAlbum')}
				</JText>

				{album.AlbumArtists && album.AlbumArtists.length > 0 && (
					<View gestureRecognizers={artistPress}>
						<JText
							fontWeight='6'
							color='primary'
							textAlign='center'
							fontSize='3'
							{...sizableTextMetrics('3')}>
							{formatArtistName(album.AlbumArtists[0].Name)}
						</JText>
					</View>
				)}

				<View
					layout={{
						flexDirection: 'row',
						justifyContent: 'center',
						gap: 13,
						marginBottom: 7,
					}}>
					<View layout={{ flex: 1, justifyContent: 'center' }}>
						{album.ProductionYear ? (
							<JText
								fontSize='2'
								fontVariant={['tabular-nums']}
								textAlign='end'
								{...sizableTextMetrics('2')}>
								{album.ProductionYear?.toString() ?? t('placeholders.unknownYear')}
							</JText>
						) : null}
					</View>

					<Separator vertical borderColor='borderColor' />

					<RunTimeTicks textAlign='start' layout={{ flex: 1 }}>
						{runTimeTicks}
					</RunTimeTicks>
				</View>

				{discs && (
					<View
						layout={{
							flexDirection: 'row',
							justifyContent: 'center',
							gap: 7,
							marginHorizontal: 7,
						}}>
						<Icon
							layout={{ flex: 1 }}
							onPress={() => playAlbum(true)}
							name='shuffle'
							accessibilityLabel={t('common.shuffle')}
							color='primary'
							size='7'
						/>

						<Button
							layout={{ flex: 3 }}
							backgroundColor='primary'
							onPress={() => playAlbum(false)}
							icon={<Icon name='play' color='background' size='7' />}>
							<JText fontSize='2' fontWeight='6' color='background'>
								{t('common.play')}
							</JText>
						</Button>

						<InstantMixIconButton
							item={album}
							navigation={navigation}
							size='7'
							layout={{ flex: 1 }}
						/>
					</View>
				)}
			</View>
		</View>
	)
}
