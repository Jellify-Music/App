import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { View } from 'unistyles'
import ItemContextMenu from '../Context/item-menu'
import ItemImage from '../Global/components/image'
import JText from '../Global/components/text'
import Icon from '../Global/components/icon'
import AlbumDownloadIndicator from '../Global/components/DownloadIndicator/album'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import { sizableTextMetrics } from '../../theme/tokens'
import navigationRef from '../../screens/navigation'
import { fetchAlbumDiscs } from '../../api/queries/item'
import { getApi } from '../../stores/auth/utils'
import { loadNewQueue } from '../../player/queuing'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import { releaseType } from './utils'

const metrics = sizableTextMetrics('2')

export default function ReleaseCard({ album }: { album: BaseItemDto }) {
	const { t } = useTranslation()

	const press = usePressable({
		onPress: () => navigationRef.dispatch(StackActions.push('Album', { album })),
		opacity: 0.6,
	})

	const play = async () => {
		try {
			const discs = await fetchAlbumDiscs(getApi(), album)
			const tracks = discs.flatMap((disc) => disc.data)
			if (tracks.length === 0) return
			await loadNewQueue({
				track: tracks[0],
				index: 0,
				tracklist: tracks,
				queue: album,
				startPlayback: true,
			})
		} catch (error) {
			handleError(error, LoggingContext.Queue, 'playArtist', {
				name: album.Name ?? t('placeholders.untitledAlbum'),
			})
		}
	}

	const playPress = usePressable({ onPress: play, opacity: 0.6 })

	const details = [
		t(`artist.releaseTypes.${releaseType(album)}`),
		album.ProductionYear?.toString(),
		album.ChildCount ? t('common.trackCount', { count: album.ChildCount }) : undefined,
	]
		.filter(Boolean)
		.join(' • ')

	return (
		<View layout={{ paddingHorizontal: 7, paddingTop: 6 }}>
			<ItemContextMenu item={album}>
				<View
					testID='artist-new-release'
					style={[themed.outlined, { cornerRadius: 16 }]}
					layout={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
					<View
						gestureRecognizers={press}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							gap: 12,
						}}>
						<ItemImage item={album} width={96} height={96} />
						<View layout={{ flex: 1 }}>
							<JText fontSize='2' fontWeight='6' color='primary' {...metrics}>
								{t('artist.newRelease')}
							</JText>
							<JText
								fontSize='5'
								fontWeight={700}
								numberOfLines={1}
								{...sizableTextMetrics('5')}>
								{album.Name ?? t('placeholders.untitledAlbum')}
							</JText>
							<JText fontSize='2' color='borderColor' numberOfLines={1} {...metrics}>
								{details}
							</JText>
						</View>
					</View>
					<AlbumDownloadIndicator album={album} />
					<View
						testID='artist-new-release-play'
						accessible
						accessibilityLabel={t('common.play')}
						gestureRecognizers={playPress}
						style={[themed.background('primary'), { cornerRadius: FULL_RADIUS }]}
						layout={{
							width: 44,
							height: 44,
							alignItems: 'center',
							justifyContent: 'center',
						}}>
						<Icon name='play' color='background' />
					</View>
				</View>
			</ItemContextMenu>
		</View>
	)
}
