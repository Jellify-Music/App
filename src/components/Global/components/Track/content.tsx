import React from 'react'
import {
	AnimationCurve,
	ContextMenu,
	type ContextMenuProps,
	type ViewSpec,
} from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { EventHandler } from '../../../../types/Events'
import Icon, { ICON_HIT_SLOP } from '../icon'
import JText, { type JTextProps } from '../text'
import { FavoriteIconView } from '../favorite-icon'
import DownloadIndicator from '../DownloadIndicator'
import { useSwipeableRowContext } from '../SwipeableRow/context'
import HideableArtwork from '../SwipeableRow/hideable-artwork'
import { isExplicit } from '../../../../utils/audio/explicit'
import { useFollowingRef } from '../../utils/Animated'
import { usePressable } from '../../../../theme/pressable'
import type { ThemeKey } from '../../../../theme/resolve'
import { sizableTextMetrics } from '../../../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'

export interface TrackRowContentProps {
	track: BaseItemDto
	showArtwork?: boolean | undefined
	textColor?: ThemeKey | undefined
	indexNumber: string
	trackName: string
	artistsText: string
	runtimeComponent: React.ReactNode
	editing?: boolean | undefined
	isFavorite: boolean | undefined
	isDownloaded: boolean
	menu: ContextMenuProps['menu']
	onPress?: EventHandler | undefined
	testID?: string | undefined
}

const ARTWORK_AREA_WIDTH = 44
const SLIDE_SECONDS = 0.3
const numberMetrics = sizableTextMetrics('3')
const nameMetrics = sizableTextMetrics('2', { flexShrink: 1 })
const artistsMetrics = sizableTextMetrics('2', { flexShrink: 1 })
const NUMBER_LAYOUT = { ...numberMetrics.layout, minWidth: 36 }
const NUMBER_FONT_VARIANT: JTextProps['fontVariant'] = ['tabular-nums']
const ROW_LAYOUT = {
	flexDirection: 'row',
	alignItems: 'center',
	flexGrow: 1,
	flexShrink: 1,
	gap: 7,
	padding: 7,
} as const
const SLIDING_LAYOUT = {
	flex: 1,
	flexGrow: 1,
	alignItems: 'flex-start',
	justifyContent: 'center',
} as const
const SUBTITLE_LAYOUT = { flexDirection: 'row', alignItems: 'center', gap: 2 } as const
const EXPLICIT_LAYOUT = { alignSelf: 'center', paddingTop: 1 } as const
const MENU_BUTTON_LAYOUT = { padding: ICON_HIT_SLOP, margin: -ICON_HIT_SLOP } as const
const TRAILING_LAYOUT = {
	flexDirection: 'row',
	justifyContent: 'flex-end',
	alignItems: 'center',
	flexGrow: 0,
	flexShrink: 1,
	gap: 2,
	margin: -8,
	padding: 8,
} as const

function SlidingTextArea({
	leftGapWidth,
	hasArtwork,
	children,
}: {
	leftGapWidth: number
	hasArtwork: boolean
	children: React.ReactNode
}) {
	const { tx, rightWidth } = useSwipeableRowContext()

	const slide = (view: ViewSpec, t: number) => {
		let offset = 0
		if (t > 0 && hasArtwork) {
			offset = -Math.min(t, Math.max(0, leftGapWidth))
		} else if (t < 0) {
			const compensate = Math.min(-t, Math.max(0, rightWidth))
			offset = compensate * 0.7
		}
		view.animate(SLIDE_SECONDS, AnimationCurve.EaseInOut, () => {
			view.setTranslation(offset, 0, 0)
		}).startAnimation()
	}
	const slideRef = useFollowingRef(tx, slide)

	return (
		<View ref={slideRef} layout={SLIDING_LAYOUT}>
			{children}
		</View>
	)
}

export default function TrackRowContent({
	track,
	showArtwork,
	textColor,
	indexNumber,
	trackName,
	artistsText,
	runtimeComponent,
	editing,
	isFavorite,
	isDownloaded,
	menu,
	onPress,
	testID,
}: TrackRowContentProps): React.JSX.Element {
	const pressable = usePressable(onPress ? { opacity: 0.5, onPress } : {})

	return (
		<View
			testID={testID}
			style={themed.plainBackground}
			layout={ROW_LAYOUT}
			gestureRecognizers={pressable}>
			{showArtwork ? (
				<HideableArtwork item={track} marginRight={0} />
			) : (
				<JText
					color={textColor}
					textAlign='center'
					fontVariant={NUMBER_FONT_VARIANT}
					fontSize='3'
					lineHeight={numberMetrics.lineHeight}
					layout={NUMBER_LAYOUT}>
					{indexNumber}
				</JText>
			)}

			<SlidingTextArea
				leftGapWidth={showArtwork ? ARTWORK_AREA_WIDTH : 0}
				hasArtwork={!!showArtwork}>
				<JText
					fontWeight='6'
					color={textColor}
					numberOfLines={1}
					fontSize='2'
					lineHeight={nameMetrics.lineHeight}
					layout={nameMetrics.layout}>
					{trackName}
				</JText>

				<View layout={SUBTITLE_LAYOUT}>
					<DownloadIndicator item={track} size='4' isDownloaded={isDownloaded} />
					<JText
						numberOfLines={1}
						color='borderColor'
						fontSize='2'
						lineHeight={artistsMetrics.lineHeight}
						layout={artistsMetrics.layout}>
						{artistsText}
					</JText>
					{isExplicit(track) && (
						<View layout={EXPLICIT_LAYOUT}>
							<Icon name='alpha-e-box-outline' color='borderColor' size='3' />
						</View>
					)}
				</View>
			</SlidingTextArea>

			<View layout={TRAILING_LAYOUT}>
				<FavoriteIconView item={track} isFavorite={isFavorite} />
				{runtimeComponent}
				{!editing && (
					<ContextMenu trigger='press' menu={menu} layout={MENU_BUTTON_LAYOUT}>
						<Icon name='dots-horizontal' />
					</ContextMenu>
				)}
			</View>
		</View>
	)
}
