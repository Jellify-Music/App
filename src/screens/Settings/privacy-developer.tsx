import React, { useState } from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { Alert } from 'app-alert'
import { useTranslation } from 'react-i18next'

import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Button from '../../components/Global/utils/button'
import Input from '../../components/Global/utils/Input'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import SettingsSection from '../../components/Settings/components/settings-section'
import SendMetricsAndCrashDataSetting from '../../components/Settings/components/settings/send-metrics-and-crash-data'
import { useReducedHapticsSetting } from '../../stores/settings/app'
import { useDeveloperOptionsEnabled, usePrId } from '../../stores/settings/developer'
import { downloadPRUpdate } from '../../services/ota/pull-request'
import { applyHapticFeedback } from '../../utils/haptics'
import { IS_FOSS_BUILD } from '../../configs/config'
import { sizableTextMetrics } from '../../theme/tokens'
import { KeyboardTapsContext } from '../../theme/keyboard-taps'
import { useScrollViewKeyboardTaps } from '../../theme/pressable'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

export default function PrivacyDeveloperScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const [reducedHaptics, setReducedHaptics] = useReducedHapticsSetting()

	const [developerOptionsEnabled, setDeveloperOptionsEnabled] = useDeveloperOptionsEnabled()
	const [prId, setPrId] = usePrId()
	const [localPrId, setLocalPrId] = useState(prId)

	const keyboardTaps = useScrollViewKeyboardTaps()

	const handleSubmitPr = () => {
		applyHapticFeedback('info')
		const trimmed = localPrId.trim()
		const parsed = Number(trimmed)
		if (!trimmed || !Number.isInteger(parsed) || parsed <= 0) {
			Alert.alert(t('common.error'), t('settings.developer.invalidPrId'))
			return
		}
		setPrId(trimmed)
		downloadPRUpdate(parsed)
	}

	return (
		<View style={themed.screen}>
			<ScrollView
				layout={{ flex: 1 }}
				showsVerticalScrollIndicator={false}
				gestureRecognizers={keyboardTaps.gestureRecognizers}>
				<KeyboardTapsContext value={keyboardTaps.keyboardShouldPersistTaps}>
					<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
						<View
							style={themed.background('background')}
							layout={{ margin: 7 }}
							testID='settings-screen-privacy-developer'>
							<SettingsSection
								title={t('settings.privacy.title')}
								icon='shield-account'
								iconColor='success'
								defaultExpanded
								collapsible={false}>
								<SendMetricsAndCrashDataSetting />

								<View
									layout={{
										flexDirection: 'row',
										alignItems: 'center',
										justifyContent: 'space-between',
									}}>
									<View layout={{ flex: 1 }}>
										<JText
											fontSize='3'
											{...sizableTextMetrics('3')}
											fontWeight='6'>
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
							</SettingsSection>

							{!IS_FOSS_BUILD && (
								<SettingsSection
									title={t('settings.developer.title')}
									icon='code-braces'
									iconColor='borderColor'
									defaultExpanded
									collapsible={false}>
									<View
										layout={{
											flexDirection: 'row',
											alignItems: 'center',
											justifyContent: 'space-between',
										}}>
										<View layout={{ flex: 1 }}>
											<JText
												fontSize='3'
												{...sizableTextMetrics('3')}
												fontWeight='6'>
												{t('settings.developer.options')}
											</JText>
											<JText
												fontSize='2'
												{...sizableTextMetrics('2')}
												color='borderColor'>
												{t('settings.developer.optionsDescription')}
											</JText>
										</View>
										<SwitchWithLabel
											testID='developer-options-switch'
											checked={developerOptionsEnabled}
											onCheckedChange={setDeveloperOptionsEnabled}
											size='2'
										/>
									</View>

									{developerOptionsEnabled && (
										<View
											layout={{
												gap: 7,
												paddingTop: 2,
											}}>
											<JText
												fontSize='2'
												{...sizableTextMetrics('2')}
												color='borderColor'>
												{t('settings.developer.prIdDescription')}
											</JText>
											<View
												layout={{
													flexDirection: 'row',
													gap: 7,
													alignItems: 'center',
												}}>
												<Input
													placeholder={t(
														'settings.developer.prIdPlaceholder',
													)}
													value={localPrId}
													onChangeText={setLocalPrId}
													keyboardType='numeric'
													flex={1}
												/>
												<Button
													circular
													backgroundColor='primary'
													onPress={handleSubmitPr}
													icon={
														<Icon
															name='check'
															color='background'
															size='7'
														/>
													}
												/>
											</View>
											{prId !== '' && (
												<JText
													color='success'
													fontSize='2'
													{...sizableTextMetrics('2')}>
													{`${t('settings.developer.currentPrId')} ${prId}`}
												</JText>
											)}
										</View>
									)}
								</SettingsSection>
							)}
						</View>
					</ScrollViewContent>
				</KeyboardTapsContext>
			</ScrollView>
		</View>
	)
}
