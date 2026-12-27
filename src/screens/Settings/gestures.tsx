import React from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { useTranslation } from 'react-i18next'

import ActionChip from '../../components/Settings/components/sections/action-chip'
import JText from '../../components/Global/components/text'
import Separator, { separatorOverflow } from '../../components/Global/components/separator'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import { useReducedHapticsSetting } from '../../stores/settings/app'
import { useSwipeSettingsStore } from '../../stores/settings/gestures'
import { sizableParagraphMetrics, sizableTextMetrics } from '../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

const CHIP_ROW = { flexDirection: 'row', flexWrap: 'wrap', gap: 7 } as const

export default function GesturesScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()
	const left = useSwipeSettingsStore((s) => s.left)
	const right = useSwipeSettingsStore((s) => s.right)
	const toggleLeft = useSwipeSettingsStore((s) => s.toggleLeft)
	const toggleRight = useSwipeSettingsStore((s) => s.toggleRight)
	const [reducedHaptics, setReducedHaptics] = useReducedHapticsSetting()

	return (
		<View style={themed.screen} testID='settings-screen-gestures'>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
					<View
						layout={{
							padding: 18,
							gap: 18,
							margin: 7,
						}}>
						<JText fontSize='2' {...sizableParagraphMetrics('2')} color='borderColor'>
							{t('settings.gestures.description')}
						</JText>

						<Separator borderColor='borderColor' />

						<View layout={{ gap: 13 }}>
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

						<View layout={{ gap: 13 }}>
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

						<Separator borderColor='borderColor' />

						<View
							layout={separatorOverflow({
								flexDirection: 'row',
								alignItems: 'center',
								justifyContent: 'space-between',
							})}>
							<View layout={{ flex: 1 }}>
								<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
									{t('settings.privacy.reduceHaptics')}
								</JText>
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'>
									{t('settings.privacy.reduceHapticsDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								checked={reducedHaptics}
								onCheckedChange={setReducedHaptics}
								size='2'
							/>
						</View>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
