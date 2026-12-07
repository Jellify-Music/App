import React from 'react'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { useTranslation } from 'react-i18next'

import ActionChip from '../../components/Settings/components/sections/action-chip'
import JText from '../../components/Global/components/text'
import Separator, { separatorOverflow } from '../../components/Global/components/separator'
import { useSwipeSettingsStore } from '../../stores/settings/gestures'
import {
	radiusTokens,
	sizableParagraphMetrics,
	sizableTextMetrics,
	spaceTokens,
} from '../../theme/tokens'

const CHIP_ROW = { flexDirection: 'row', flexWrap: 'wrap', gap: spaceTokens['2'] } as const

export default function GesturesScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()
	const left = useSwipeSettingsStore((s) => s.left)
	const right = useSwipeSettingsStore((s) => s.right)
	const toggleLeft = useSwipeSettingsStore((s) => s.toggleLeft)
	const toggleRight = useSwipeSettingsStore((s) => s.toggleRight)

	return (
		<View className='bg-background' layout={{ flex: 1 }} testID='settings-screen-gestures'>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
					<View
						className='border-borderColor'
						layout={{
							borderWidth: spaceTokens['1'],
							padding: spaceTokens['4'],
							gap: spaceTokens['4'],
							margin: spaceTokens['2'],
						}}
						style={{ cornerRadius: radiusTokens['4'] }}>
						<JText fontSize='2' {...sizableParagraphMetrics('2')} color='borderColor'>
							{t('settings.gestures.description')}
						</JText>

						<Separator borderColor='borderColor' />

						<View layout={{ gap: spaceTokens['3'] }}>
							<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
								{t('settings.gestures.swipeLeft')}
							</JText>
							<View layout={CHIP_ROW}>
								<ActionChip
									testID='swipe-left-chip-favorite'
									active={left.includes('ToggleFavorite')}
									label={t('settings.gestures.favorite')}
									icon='heart'
									onPress={() => toggleLeft('ToggleFavorite')}
								/>
								<ActionChip
									testID='swipe-left-chip-add-to-playlist'
									active={left.includes('AddToPlaylist')}
									label={t('context.addToPlaylist')}
									icon='plus-circle-outline'
									onPress={() => toggleLeft('AddToPlaylist')}
								/>
								<ActionChip
									testID='swipe-left-chip-add-to-queue'
									active={left.includes('AddToQueue')}
									label={t('context.playLater')}
									icon='playlist-play'
									onPress={() => toggleLeft('AddToQueue')}
								/>
								<ActionChip
									testID='swipe-left-chip-play-next'
									active={left.includes('PlayNext')}
									label={t('context.playNext')}
									icon='playlist-music'
									onPress={() => toggleLeft('PlayNext')}
								/>
							</View>
						</View>

						<View layout={separatorOverflow({ gap: spaceTokens['3'] })}>
							<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
								{t('settings.gestures.swipeRight')}
							</JText>
							<View layout={CHIP_ROW}>
								<ActionChip
									testID='swipe-right-chip-favorite'
									active={right.includes('ToggleFavorite')}
									label={t('settings.gestures.favorite')}
									icon='heart'
									onPress={() => toggleRight('ToggleFavorite')}
								/>
								<ActionChip
									testID='swipe-right-chip-add-to-playlist'
									active={right.includes('AddToPlaylist')}
									label={t('context.addToPlaylist')}
									icon='plus-circle-outline'
									onPress={() => toggleRight('AddToPlaylist')}
								/>
								<ActionChip
									testID='swipe-right-chip-add-to-queue'
									active={right.includes('AddToQueue')}
									label={t('context.playLater')}
									icon='playlist-play'
									onPress={() => toggleRight('AddToQueue')}
								/>
								<ActionChip
									testID='swipe-right-chip-play-next'
									active={right.includes('PlayNext')}
									label={t('context.playNext')}
									icon='playlist-music'
									onPress={() => toggleRight('PlayNext')}
								/>
							</View>
						</View>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
