import React from 'react'
import { Animated, fadeIn } from 'app-animations'
import { View } from 'nitro-ui-renderer'
import { StackActions } from '@react-navigation/core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import { Ticker } from '../../Global/components/ticker'
import FavoriteButton from '../../Global/components/favorite-button'
import Icon, { ICON_HIT_SLOP } from '../../Global/components/icon'
import ItemContextMenu from '../../Context/item-menu'
import JText from '../../Global/components/text'
import { useCurrentTrack } from '../../../stores/player/queue'
import { isExplicit } from '../../../utils/audio/explicit'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import { useAlbum } from '../../../api/queries/album'
import navigationRef from '../../../screens/navigation'
import usePlayerStore from '../../../stores/player'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'

const textMetrics = sizableTextMetrics('4')

export default function SongInfo(): React.JSX.Element {
	const { t } = useTranslation()

	const currentTrack = useCurrentTrack()

	const item = getTrackDto(currentTrack)

	const { data: album } = useAlbum(
		item && item.AlbumId ? ({ Id: item.AlbumId } as BaseItemDto) : ({} as BaseItemDto),
	)

	const trackTitle = currentTrack?.title ?? t('placeholders.untitledTrack')
	const artistName = currentTrack?.artist ?? t('placeholders.unknownArtist')
	const explicit = isExplicit(item)
	const artistKey = `${artistName}-${item?.AlbumId ?? 'no-album'}-${explicit}`

	const handleTrackPress = () => {
		if (album) {
			usePlayerStore.getState().setPlayerOpen(false)
			navigationRef.dispatch(
				StackActions.push('Album', {
					album,
				}),
			)
		}
	}

	const handleArtistPress = () => {
		if (item?.ArtistItems) {
			if (item.ArtistItems.length > 1) {
				usePlayerStore.getState().setMultipleArtists(item.ArtistItems)
			} else {
				usePlayerStore.getState().setPlayerOpen(false)
				navigationRef.dispatch(
					StackActions.push('Artist', {
						artist: item.ArtistItems[0],
					}),
				)
			}
		}
	}

	const titlePressable = usePressable({
		onPress: handleTrackPress,
		opacity: ICON_PRESS_STYLES.press,
	})
	const artistPressable = usePressable({
		onPress: handleArtistPress,
		opacity: ICON_PRESS_STYLES.press,
	})

	return (
		<View layout={{ flexDirection: 'row' }}>
			<View layout={{ justifyContent: 'flex-start', flex: 1 }}>
				<View layout={{ gap: 2 }}>
					<Animated.View
						{...fadeIn}
						key={`${currentTrack?.id ?? 'unknown-track'}-song-info`}>
						<Ticker key={`${currentTrack?.id ?? 'no-track'}-title`}>
							<View gestureRecognizers={titlePressable}>
								<JText fontSize='4' fontWeight='6' {...textMetrics}>
									{trackTitle}
								</JText>
							</View>
						</Ticker>
					</Animated.View>

					<Animated.View {...fadeIn} key={`${artistKey}-artist-info`}>
						<Ticker key={`${artistKey}-artist`}>
							<View gestureRecognizers={artistPressable}>
								<JText
									fontSize='4'
									fontWeight='6'
									color={'primary'}
									{...textMetrics}>
									{artistName}
								</JText>
							</View>
							{explicit && (
								<View
									layout={{
										alignSelf: 'center',
										paddingTop: 5.3,
										paddingLeft: 2,
									}}>
									<Icon name='alpha-e-box-outline' color='color' size='5' />
								</View>
							)}
						</Ticker>
					</Animated.View>
				</View>
			</View>

			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'flex-end',
					alignItems: 'center',
					flexShrink: 1,
					gap: 13,
					paddingLeft: 2,
				}}>
				{currentTrack && item && (
					<>
						<FavoriteButton item={item} />

						<ItemContextMenu
							item={item}
							trigger='press'
							layout={{ padding: ICON_HIT_SLOP, margin: -ICON_HIT_SLOP }}>
							<Icon name='dots-horizontal-circle-outline' />
						</ItemContextMenu>
					</>
				)}
			</View>
		</View>
	)
}
