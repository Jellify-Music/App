import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import Icon from '../Global/components/icon'
import ItemImage from '../Global/components/image'
import JText from '../Global/components/text'
import { RunTimeTicks } from '../Global/utils/time-codes'
import Button from '../Global/utils/button'
import { InstantMixButton } from '../Global/components/instant-mix-button'
import { useAlbumDiscs } from '../../api/queries/album'
import { formatArtistName } from '../../utils/formatting/artist-names'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { loadNewQueue } from '../../player/queuing'
import { useTheme } from '../../theme'
import { usePressable } from '../../theme/pressable'
import { lineBoxMetrics, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

/**
 * Renders a header for an Album's track list
 * @param album The {@link BaseItemDto} of the album to render the header for
 * @returns A React component
 */
export default function AlbumTrackListHeader({ album }: { album: BaseItemDto }): React.JSX.Element {
	const { t } = useTranslation()

	const theme = useTheme()

	const { data: discs } = useAlbumDiscs(album)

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
		<View layout={{ margin: spaceTokens['2'] }}>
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
					marginTop: spaceTokens['2'],
					justifyContent: 'center',
					gap: spaceTokens['2'],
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
						gap: spaceTokens['3'],
						marginBottom: spaceTokens['2'],
					}}>
					<View layout={{ flex: 1, justifyContent: 'center' }}>
						{album.ProductionYear ? (
							<JText fontSize='2' textAlign='end' {...sizableTextMetrics('2')}>
								{album.ProductionYear?.toString() ?? t('placeholders.unknownYear')}
							</JText>
						) : null}
					</View>

					<View layout={{ width: 0, alignSelf: 'stretch' }}>
						<View
							style={{ background: theme.borderColor }}
							layout={{
								position: 'absolute',
								top: 0,
								bottom: 0,
								left: -0.5,
								width: 1,
							}}
						/>
					</View>

					<RunTimeTicks textAlign='start' layout={{ flex: 1 }}>
						{album.RunTimeTicks}
					</RunTimeTicks>
				</View>

				{discs && (
					<View
						layout={{
							flexDirection: 'row',
							gap: spaceTokens['2'],
							marginHorizontal: spaceTokens['2'],
						}}>
						<Button
							icon={<Icon size='7' name='play' color='background' />}
							borderRadius='2'
							backgroundColor='primary'
							onPress={() => playAlbum(false)}
							layout={{ flex: 1 }}>
							<JText fontSize='2' fontWeight='6' color='background'>
								{t('common.play')}
							</JText>
						</Button>

						<Button
							icon={<Icon size='7' name='shuffle' color='primary' />}
							borderRadius='2'
							borderColor='primary'
							borderWidth='1'
							onPress={() => playAlbum(true)}
							layout={{ flex: 1 }}>
							<JText fontSize='2' fontWeight='6' color='primary'>
								{t('common.shuffle')}
							</JText>
						</Button>

						<InstantMixButton item={album} navigation={navigation} />
					</View>
				)}
			</View>
		</View>
	)
}
