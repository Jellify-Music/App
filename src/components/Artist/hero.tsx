import { ImageType, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { withAlpha } from 'dorisha/color'
import { paragraphMetrics } from 'dorisha/fonts'
import { useTranslation } from 'react-i18next'
import { View } from 'unistyles'
import ItemImage from '../Global/components/image'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { RemoteImage } from '../Global/utils/remote-image'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import { bodyLineHeights, fontSizeTokens } from '../../theme/tokens'
import { useTheme } from '../../theme'
import { getItemImageUrl, type ImageUrlOptions } from '../../api/queries/image/utils'
import { fetchAlbumDiscs } from '../../api/queries/item'
import { getApi } from '../../stores/auth/utils'
import { loadNewQueue } from '../../player/queuing'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import { useArtistContext } from '../../providers/Artist'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import { useArtistPageSettingsStore } from '../../stores/settings/artist-page'

const HERO_HEIGHT = 296

const backdropOptions: ImageUrlOptions = { maxWidth: 1440, maxHeight: 1440 }
const logoOptions: ImageUrlOptions = { maxWidth: 1000, maxHeight: 400 }

export const useHeroHeight = () => HERO_HEIGHT + useSafeAreaInsets().top

export default function ArtistHero({ artist }: { artist: BaseItemDto }) {
	const { t } = useTranslation()

	const height = useHeroHeight()

	const { background } = useTheme()

	const showLogo = useArtistPageSettingsStore((state) => state.showLogo)

	const logo =
		showLogo && artist.ImageTags?.Logo
			? getItemImageUrl(artist, ImageType.Logo, logoOptions)
			: undefined

	return (
		<View layout={{ height, overflow: 'hidden' }}>
			<ItemImage
				item={artist}
				type={ImageType.Backdrop}
				cornered
				width='100%'
				height={height}
				imageOptions={backdropOptions}
			/>
			<View
				isUserInteractionEnabled={false}
				layout={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 184 }}
				style={{
					background: {
						type: 'linear-gradient',
						colors: [
							withAlpha(background, 0),
							withAlpha(background, 0.55),
							withAlpha(background, 0.95),
							background,
						],
					},
				}}
			/>
			<View
				isUserInteractionEnabled={false}
				layout={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120 }}
				style={{
					background: {
						type: 'linear-gradient',
						colors: [withAlpha(background, 0.8), withAlpha(background, 0)],
					},
				}}
			/>
			{logo && (
				<View
					isUserInteractionEnabled={false}
					layout={{
						position: 'absolute',
						left: 16,
						right: 16,
						bottom: 104,
						height: 96,
						alignItems: 'center',
						justifyContent: 'center',
					}}>
					<RemoteImage
						url={logo}
						testID='artist-logo'
						resizeMode='contain'
						layout={{ width: '75%', height: '100%' }}
					/>
				</View>
			)}
			{/* Without a logo the name sits bottom left, beside the pill */}
			<View
				layout={{
					position: 'absolute',
					left: 16,
					right: 16,
					bottom: 8,
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'flex-end',
					gap: 12,
				}}>
				{!logo && (
					<JText
						testID='artist-name'
						fontSize='6'
						fontWeight='8'
						numberOfLines={2}
						{...paragraphMetrics(fontSizeTokens['6'], bodyLineHeights['8'], {
							flex: 1,
						})}>
						{artist.Name ?? t('placeholders.unknownArtist')}
					</JText>
				)}
				<PlayPill artist={artist} />
			</View>
		</View>
	)
}

function PlayPill({ artist }: { artist: BaseItemDto }) {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const { albums } = useArtistContext()

	const playArtist = async (shuffled: boolean) => {
		if (!albums || albums.length === 0) return

		try {
			const albumDiscs = await Promise.all(
				albums.map((album) => fetchAlbumDiscs(getApi(), album)),
			)
			const tracks = albumDiscs.flatMap((discs) => discs.flatMap((disc) => disc.data))

			if (tracks.length === 0) return

			await loadNewQueue({
				track: tracks[0],
				index: 0,
				tracklist: tracks,
				queue: artist,
				shuffled,
				startPlayback: true,
			})
		} catch (error) {
			handleError(error, LoggingContext.Queue, 'playArtist', {
				name: artist.Name ?? t('placeholders.unknownArtist'),
			})
		}
	}

	return (
		<View
			style={[
				themed.outlined,
				themed.background('background75'),
				{ cornerRadius: FULL_RADIUS },
			]}
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 4,
				paddingLeft: 8,
				paddingRight: 4,
				height: 56,
			}}>
			<PillButton
				testID='artist-radio'
				label={t('common.mix')}
				onPress={() => navigation.navigate('InstantMix', { item: artist })}>
				<Icon name='access-point' color='success' />
			</PillButton>
			<PillButton
				testID='artist-shuffle'
				label={t('common.shuffle')}
				onPress={() => playArtist(true)}>
				<Icon name='shuffle' color='primary' />
			</PillButton>
			<PillButton
				testID='artist-play'
				label={t('common.play')}
				filled
				onPress={() => playArtist(false)}>
				<Icon name='play' color='background' />
			</PillButton>
		</View>
	)
}

function PillButton({
	testID,
	label,
	filled,
	onPress,
	children,
}: {
	testID: string
	label: string
	filled?: boolean
	onPress: () => void
	children: React.ReactNode
}) {
	const press = usePressable({ onPress, opacity: 0.5 })

	return (
		<View
			testID={testID}
			accessible
			accessibilityLabel={label}
			gestureRecognizers={press}
			style={[
				{ cornerRadius: FULL_RADIUS },
				filled ? themed.background('primary') : undefined,
			]}
			layout={{
				width: filled ? 48 : 52,
				height: 48,
				alignItems: 'center',
				justifyContent: 'center',
			}}>
			{children}
		</View>
	)
}
