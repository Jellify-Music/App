import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { useTranslation } from 'react-i18next'
import LookaheadSettings from '../../components/Settings/components/settings/lookahead'
import RadioGroup from '../../components/Global/components/radio-group'
import JText from '../../components/Global/components/text'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import { RadioGroupItemWithLabel } from '../../components/Global/utils/radio-group-item-with-label'
import { usePlayerSettingsStore } from '../../stores/settings/player'
import { StreamingQuality } from '../../enums/audio-quality'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

export default function PlaybackScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const {
		streamingQuality,
		setStreamingQuality,
		enableAudioNormalization,
		setEnableAudioNormalization,
		displayAudioQualityBadge,
		setDisplayAudioQualityBadge,
	} = usePlayerSettingsStore()

	return (
		<View className='bg-background' layout={{ flex: 1 }} testID='settings-screen-playback'>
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
						<View layout={{ gap: spaceTokens['3'] }}>
							<View layout={{ gap: spaceTokens['1'] }}>
								<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
									{t('settings.playback.streamingQuality')}
								</JText>
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'>
									{t('settings.playback.streamingQualityDescription')}
								</JText>
							</View>
							<RadioGroup
								value={streamingQuality}
								onValueChange={(value) =>
									setStreamingQuality(value as StreamingQuality)
								}
								gap='3'>
								<RadioGroupItemWithLabel
									size='3'
									value={StreamingQuality.Original}
									label={t('settings.quality.original')}
								/>
								<RadioGroupItemWithLabel
									size='3'
									value={StreamingQuality.High}
									label={t('settings.quality.high')}
								/>
								<RadioGroupItemWithLabel
									size='3'
									value={StreamingQuality.Medium}
									label={t('settings.quality.medium')}
								/>
								<RadioGroupItemWithLabel
									size='3'
									value={StreamingQuality.Low}
									label={t('settings.quality.low')}
								/>
							</RadioGroup>
						</View>

						<View
							layout={{
								flexDirection: 'row',
								alignItems: 'center',
								justifyContent: 'space-between',
							}}>
							<View layout={{ flex: 1 }}>
								<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
									{t('settings.playback.normalization')}
								</JText>
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'>
									{t('settings.playback.normalizationDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								checked={enableAudioNormalization}
								onCheckedChange={setEnableAudioNormalization}
								size='2'
							/>
						</View>

						<View
							layout={{
								flexDirection: 'row',
								alignItems: 'center',
								justifyContent: 'space-between',
							}}>
							<View layout={{ flex: 1 }}>
								<JText fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
									{t('settings.playback.qualityBadge')}
								</JText>
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'>
									{t('settings.playback.qualityBadgeDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								checked={displayAudioQualityBadge}
								onCheckedChange={setDisplayAudioQualityBadge}
								size='2'
							/>
						</View>

						<LookaheadSettings />
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
