import React from 'react'
import { AnimationCurve, View, type ViewSpec } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { EventHandler } from '../../../../types/Events'
import Icon from '../icon'
import JText from '../text'
import FavoriteIcon from '../favorite-icon'
import DownloadIndicator from '../DownloadIndicator'
import { useSwipeableRowContext } from '../SwipeableRow/context'
import HideableArtwork from '../SwipeableRow/hideable-artwork'
import { isExplicit } from '../../../../utils/audio/explicit'
import { useFollowingRef } from '../../utils/Animated'
import { usePressable } from '../../../../theme/pressable'
import type { ThemeKey } from '../../../../theme/resolve'
import { sizableTextMetrics, sizeTokens, spaceTokens } from '../../../../theme/tokens'

export interface TrackRowContentProps {
	track: BaseItemDto
	showArtwork?: boolean | undefined
	textColor?: ThemeKey | undefined
	indexNumber: string
	trackName: string
	artistsText: string
	runtimeComponent: React.ReactNode
	editing?: boolean | undefined
	handleIconPress: EventHandler
	onPress?: EventHandler | undefined
	testID?: string | undefined
}

const ARTWORK_AREA_WIDTH = sizeTokens['4']
const SLIDE_SECONDS = 0.3
const numberMetrics = sizableTextMetrics('3')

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
		<View ref={slideRef} layout={{ flex: 1, flexGrow: 1 }}>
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
	handleIconPress,
	onPress,
	testID,
}: TrackRowContentProps): React.JSX.Element {
	const pressable = usePressable({ opacity: 0.5, onPress })

	return (
		<View
			testID={testID}
			className='bg-background'
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				flexGrow: 1,
				flexShrink: 1,
				gap: spaceTokens['2'],
				padding: spaceTokens['2'],
			}}
			gestureRecognizers={pressable}>
			{showArtwork ? (
				<HideableArtwork item={track} marginRight='0' />
			) : (
				<JText
					key={`${track.Id}-number`}
					color={textColor}
					textAlign='center'
					fontVariant={['tabular-nums']}
					fontSize='3'
					lineHeight={numberMetrics.lineHeight}
					layout={{ ...numberMetrics.layout, minWidth: sizeTokens['3'] }}>
					{indexNumber}
				</JText>
			)}

			<SlidingTextArea
				leftGapWidth={showArtwork ? ARTWORK_AREA_WIDTH : 0}
				hasArtwork={!!showArtwork}>
				<View layout={{ alignItems: 'flex-start', justifyContent: 'center' }}>
					<View layout={{ flexDirection: 'row', alignItems: 'center' }}>
						<JText
							key={`${track.Id}-name`}
							fontWeight='6'
							color={textColor}
							numberOfLines={1}
							fontSize='2'
							{...sizableTextMetrics('2', { flexShrink: 1 })}>
							{trackName}
						</JText>
					</View>

					<View
						layout={{
							flexDirection: 'row',
							alignItems: 'center',
							gap: spaceTokens['1'],
						}}>
						<DownloadIndicator item={track} size='4' />
						<JText
							key={`${track.Id}-artists`}
							numberOfLines={1}
							color='borderColor'
							fontSize='2'
							{...sizableTextMetrics('2', { flexShrink: 1 })}>
							{artistsText}
						</JText>
						{isExplicit(track) && (
							<View
								layout={{
									alignSelf: 'center',
									paddingTop: spaceTokens['0-5'],
								}}>
								<Icon name='alpha-e-box-outline' color='borderColor' size='3' />
							</View>
						)}
					</View>
				</View>
			</SlidingTextArea>

			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'flex-end',
					alignItems: 'center',
					flexGrow: 0,
					flexShrink: 1,
					gap: spaceTokens['1'],
				}}>
				<FavoriteIcon item={track} />
				{runtimeComponent}
				{!editing && <Icon name='dots-horizontal' onPress={handleIconPress} />}
			</View>
		</View>
	)
}
