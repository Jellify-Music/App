import React, { useRef } from 'react'
import { type ViewSpec } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import Icon, { ICON_HIT_SLOP } from './icon'
import ItemContextMenu from '../../Context/item-menu'
import JText from './text'
import FavoriteIcon from './favorite-icon'
import SwipeableRow from './SwipeableRow'
import HideableArtwork from './SwipeableRow/hideable-artwork'
import { useSwipeableRowContext } from './SwipeableRow/context'
import { RunTimeTicks } from '../utils/time-codes'
import { buildSwipeConfig } from '../utils/swipe-actions'
import { useFollowingRef } from '../utils/Animated'
import { springParams } from '../utils/Animated/easing'
import { QueuingType } from '../../../enums/queuing-type'
import navigationRef from '../../../screens/navigation'
import warmItemContext from '../../../utils/fetching/item-context'
import type { EventHandler } from '../../../types/Events'
import { useSwipeSettingsStore } from '../../../stores/settings/gestures'
import { useIsFavorite } from '../../../api/queries/user-data'
import { useAddFavorite, useRemoveFavorite } from '../../../api/mutations/favorite'
import { useHideRunTimesSetting } from '../../../stores/settings/app'
import type { Queue } from '../../../services/types/queue-item'
import { formatArtistName } from '../../../utils/formatting/artist-names'
import { addToQueue, loadNewQueue } from '../../../player/queuing'
import { openAddToPlaylistSheet } from '../../../stores/add-to-playlist'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import { getItemRowDetails, getItemRowPress, getPlaylistTrackCount } from './item-row-utils'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface ItemRowProps {
	item: BaseItemDto
	circular?: boolean
	onPress?: EventHandler
	queueName?: Queue
	sortingByReleasedDate?: boolean | undefined
	testID?: string
}

const MENU_BUTTON_LAYOUT = { padding: ICON_HIT_SLOP, margin: -ICON_HIT_SLOP } as const
const ARTWORK_AREA_WIDTH = 44 + 7
const slideSpring = springParams()
const readSwipeSettings = () => useSwipeSettingsStore.getState()
const textMetrics = sizableTextMetrics('2')

/**
 * Displays an item as a row in a list.
 *
 * This is used in the Search and Library Tabs, as well as the Home and Discover Tabs
 * when viewing a full list of items from a section
 *
 * @param item - The item to display.
 * @param queueName - The name of the queue.
 */
export default function ItemRow({
	item,
	circular,
	onPress,
	queueName,
	sortingByReleasedDate,
	testID,
}: ItemRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const { mutate: addFavorite } = useAddFavorite()
	const { mutate: removeFavorite } = useRemoveFavorite()
	const [hideRunTimes] = useHideRunTimesSetting()
	const { data: isFavorite } = useIsFavorite(item)

	const onPressIn = () => warmItemContext(item)

	const onPressCallback = async () => {
		if (onPress) {
			await onPress()
			return
		}
		const action = getItemRowPress(item)
		if (action.kind === 'play') {
			loadNewQueue({
				track: item,
				tracklist: [item],
				index: 0,
				queue: queueName ?? 'Search',
				startPlayback: true,
			})
		} else if (action.kind === 'navigate') {
			navigationRef.dispatch(StackActions.push(action.route.name, action.route.params))
		}
	}

	const isAudio = item.Type === BaseItemKind.Audio
	const renderRunTime = isAudio && !hideRunTimes
	const playlistTrackCount = getPlaylistTrackCount(item)

	const { left: leftSettings, right: rightSettings } = readSwipeSettings()

	const swipeConfig = isAudio
		? buildSwipeConfig({
				left: leftSettings,
				right: rightSettings,
				t,
				handlers: {
					addToQueue: async () =>
						await addToQueue({
							tracks: [item],
							queuingType: QueuingType.PlayLater,
						}),
					toggleFavorite: () =>
						isFavorite ? removeFavorite({ item }) : addFavorite({ item }),
					addToPlaylist: () => openAddToPlaylistSheet({ tracks: [item] }),
					playNext: async () =>
						await addToQueue({
							tracks: [item],
							queuingType: QueuingType.PlayNext,
						}),
				},
			})
		: {}

	const pressable = usePressable(
		isAudio
			? {}
			: {
					opacity: 0.5,
					onPress: onPressCallback,
					onPressIn,
				},
	)

	const row = (
		<View
			testID={testID ?? (item.Id ? `item-row-${item.Id}` : undefined)}
			style={themed.background('background')}
			layout={{
				width: '100%',
				flexDirection: 'row',
				padding: 7,
			}}
			gestureRecognizers={pressable}>
			<HideableArtwork item={item} circular={circular} />
			<SlidingTextArea leftGapWidth={ARTWORK_AREA_WIDTH}>
				<ItemRowDetails item={item} sortingByReleasedDate={sortingByReleasedDate} />
			</SlidingTextArea>

			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'flex-end',
					alignItems: 'center',
					flexShrink: 1,
					margin: -8,
					padding: 8,
				}}>
				{renderRunTime ? (
					<RunTimeTicks>{item.RunTimeTicks}</RunTimeTicks>
				) : playlistTrackCount !== undefined ? (
					<JText fontSize='2' color='borderColor' {...textMetrics}>
						{t('common.trackCount', { count: playlistTrackCount })}
					</JText>
				) : null}
				<FavoriteIcon item={item} />

				<ItemContextMenu item={item} trigger='press' layout={MENU_BUTTON_LAYOUT}>
					<Icon name='dots-horizontal' />
				</ItemContextMenu>
			</View>
		</View>
	)

	return (
		<ItemContextMenu item={item}>
			{isAudio ? (
				<SwipeableRow id={item.Id} {...swipeConfig} onPress={onPressCallback}>
					{row}
				</SwipeableRow>
			) : (
				row
			)}
		</ItemContextMenu>
	)
}

function ItemRowDetails({
	item,
	sortingByReleasedDate,
}: {
	item: BaseItemDto
	sortingByReleasedDate?: boolean | undefined
}): React.JSX.Element {
	const { t } = useTranslation()

	// Not useRoute: rows also render in sheets outside of a navigator
	const routeName = navigationRef.getCurrentRoute()?.name ?? ''
	const details = getItemRowDetails(item, routeName)
	const isAudio = item.Type === BaseItemKind.Audio

	return (
		<View layout={{ alignItems: 'flex-start', justifyContent: 'center', flexGrow: 1 }}>
			<JText fontSize='2' fontWeight='6' numberOfLines={1} {...textMetrics}>
				{item.Name ?? ''}
			</JText>

			{details.artistName && (
				<JText color='borderColor' numberOfLines={1} fontSize='2' {...textMetrics}>
					{formatArtistName(
						item.AlbumArtist,
						!isAudio && sortingByReleasedDate
							? item.ProductionYear?.toString()
							: undefined,
					)}
				</JText>
			)}

			{details.productionYear && (
				<View layout={{ flexDirection: 'row', gap: 7 }}>
					<JText fontSize='2' color='borderColor' numberOfLines={1} {...textMetrics}>
						{item.ProductionYear?.toString() ?? t('placeholders.unknownYear')}
					</JText>

					<JText fontSize='2' color='borderColor' {...textMetrics}>
						•
					</JText>

					<RunTimeTicks>{item.RunTimeTicks}</RunTimeTicks>
				</View>
			)}

			{details.genres && item.Genres && (
				<JText fontSize='2' color='borderColor' numberOfLines={1} {...textMetrics}>
					{item.Genres.join(', ')}
				</JText>
			)}
		</View>
	)
}

function SlidingTextArea({
	leftGapWidth,
	children,
}: {
	leftGapWidth: number
	children: React.ReactNode
}): React.JSX.Element {
	const { tx, rightWidth } = useSwipeableRowContext()
	const spacing = 7
	const last = useRef(0)

	const slide = (view: ViewSpec, value: number) => {
		let offset = 0
		if (value > 0 && leftGapWidth > 0) {
			offset = -Math.min(value, leftGapWidth)
		} else if (value < 0) {
			const rightSpace = Math.max(0, rightWidth)
			const compensate = Math.min(-value, rightSpace)
			const progress = rightSpace > 0 ? compensate / rightSpace : 1
			offset = compensate * 0.7 + spacing * progress
		}
		if (offset === last.current) return
		last.current = offset
		view.animateSpring(slideSpring.duration, slideSpring.dampingRatio, () => {
			view.setTranslation(offset, 0, 0)
		}).startAnimation()
	}
	const slideRef = useFollowingRef(tx, slide)

	return (
		<View ref={slideRef} layout={{ flex: 5, flexShrink: 1, paddingRight: spacing }}>
			{children}
		</View>
	)
}
