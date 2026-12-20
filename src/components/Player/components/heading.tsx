import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useQueueRef } from '../../../stores/player/queue'
import { Ticker } from '../../Global/utils/Animated/text'
import { IconGlyph } from '../../Global/components/icon'
import JText from '../../Global/components/text'
import navigationRef from '../../../screens/navigation'
import { useTranslation } from 'react-i18next'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import type { Queue } from '../../../services/types/queue-item'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import { PLAYER_HORIZONTAL_INSET } from '../../../configs/styling/dimensions'
import { CommonActions } from '@react-navigation/core'
import usePlayerStore from '../../../stores/player'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'

const ICON_SIZE = 22

export default function PlayerHeading(): React.JSX.Element {
	const { t } = useTranslation()

	const queueRef = useQueueRef()

	const queueRefIsItem = !!queueRef && typeof queueRef === 'object'

	const playingFrom = !queueRef
		? t('placeholders.untitled')
		: typeof queueRef === 'object'
			? (queueRef.Name ?? t('placeholders.untitled'))
			: queueRef

	const onPlayingFromPress = () => {
		handleQueueRefNavigation(queueRef)
	}

	const onBackPress = () => {
		usePlayerStore.getState().setPlayerOpen(false)
	}

	const backPressable = usePressable({ onPress: onBackPress })

	const playingFromPressable = usePressable({
		onPress: onPlayingFromPress,
		opacity: queueRefIsItem ? ICON_PRESS_STYLES.press : undefined,
	})

	return (
		<View
			layout={{
				flexDirection: 'row',
				flexShrink: 1,
				justifyContent: 'center',
				marginHorizontal: PLAYER_HORIZONTAL_INSET,
			}}>
			<View
				testID='player-close-button'
				accessibilityLabel={t('player.close')}
				gestureRecognizers={backPressable}
				layout={{
					alignSelf: 'center',
					width: ICON_SIZE,
					marginRight: 8,
					flexShrink: 0,
				}}>
				<IconGlyph name='chevron-down' size={ICON_SIZE} color='color' />
			</View>

			<View layout={{ flex: 1, alignItems: 'center', gap: 2 }}>
				<JText fontSize='2' {...sizableTextMetrics('2')}>
					{t('player.playingFrom')}
				</JText>
				<Ticker testID='player-queue-link' centered>
					<View gestureRecognizers={playingFromPressable}>
						<JText
							fontWeight='6'
							numberOfLines={1}
							fontSize='3'
							{...sizableTextMetrics('3')}>
							{playingFrom}
						</JText>
					</View>
				</Ticker>
			</View>

			<View layout={{ marginLeft: 8, width: ICON_SIZE, flexShrink: 0 }} />
		</View>
	)
}

/**
 * Handles navigation based on the type of the queue reference.
 *
 * @param queueRef The referring item or title of the currently playing queue
 *
 * @returns void
 */
function handleQueueRefNavigation(queueRef: Queue | undefined) {
	const action = getQueueRefNavigationAction(queueRef)

	if (!action) return

	usePlayerStore.getState().setPlayerOpen(false)
	navigationRef.dispatch(action)
}

/**
 * Builds the navigation action for a queue reference, if it refers to a navigable item.
 *
 * @param queueRef The referring item or title of the currently playing queue
 *
 * @returns The navigation action, or undefined if the queue reference isn't navigable
 */
function getQueueRefNavigationAction(queueRef: Queue | undefined) {
	if (!queueRef || typeof queueRef !== 'object') return undefined

	switch (queueRef.Type) {
		case BaseItemKind.MusicAlbum:
			return CommonActions.navigate('Album', { album: queueRef })
		case BaseItemKind.MusicArtist:
			return CommonActions.navigate('Artist', { artist: queueRef })
		case BaseItemKind.Playlist:
			return CommonActions.navigate('Playlist', {
				playlist: queueRef,
				canEdit: queueRef.CanDelete ?? false,
			})
		default:
			return undefined
	}
}
