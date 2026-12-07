import usePatrons from '../../api/queries/patrons'
import useSpecialThanks from '../../api/queries/special-thanks'
import { PRIVACY_POLICY_URL, SOURCE_CODE_URL } from '../../configs/privacy.config'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { useInfoCaption } from '../../hooks/use-caption'
import { downloadUpdate } from '../../services/ota'
import { IS_FOSS_BUILD } from '../../configs/config'
import React from 'react'
import pkg from '../../../package.json'
import { Linking } from 'nitro-ui-core'
import { getStoredOtaVersion } from 'app-ota'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import SupporterList from './components/supporter-list'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import JText, { DecorativeTextContext } from '../Global/components/text'
import JellifyLogo from '../Branding/logo'
import Separator, { separatorOverflow } from '../Global/components/separator'
import { usePressable } from '../../theme/pressable'
import type { ThemeKey } from '../../theme/resolve'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import { useTranslation } from 'react-i18next'

const H4_FONT_SIZE = 24
const H4_LINE_HEIGHT = 29

const boxLayout = {
	padding: spaceTokens['4'],
	borderWidth: spaceTokens['1'],
} as const

const linkRowLayout = {
	flexDirection: 'row',
	gap: spaceTokens['4'],
	flexWrap: 'wrap',
} as const

function AboutLink({
	icon,
	color,
	label,
	onPress,
	testID,
}: {
	icon: MaterialDesignIconsIconName
	color: ThemeKey
	label: string
	onPress: () => void
	testID?: string
}): React.JSX.Element {
	const press = usePressable({ onPress, opacity: ICON_PRESS_STYLES.press })

	return (
		<View
			layout={{ flexDirection: 'row', alignItems: 'center', gap: spaceTokens['1'] }}
			gestureRecognizers={press}
			testID={testID}>
			<Icon name={icon} size='7' color={color} />
			{/* Android lays Text out 1px narrower than measured and wraps the last word: #277 */}
			<View layout={{ marginRight: -1 }}>
				<JText fontSize='2' fontWeight='4' {...sizableTextMetrics('2')}>
					{label}
				</JText>
				<LabelWidth label={label} />
			</View>
		</View>
	)
}

function LabelWidth({ label }: { label: string }): React.JSX.Element {
	return (
		<DecorativeTextContext.Provider value>
			<JText
				fontSize='2'
				fontWeight='4'
				layout={{ height: 0, paddingRight: 1 }}
				style={{ opacity: 0 }}>
				{label}
			</JText>
		</DecorativeTextContext.Provider>
	)
}

export default function About(): React.JSX.Element {
	const { t } = useTranslation()

	const patrons = usePatrons()
	const specialThanks = useSpecialThanks()
	const { data: caption } = useInfoCaption()
	const otaVersion = getStoredOtaVersion()

	return (
		<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
			<ScrollViewContent layout={{ padding: spaceTokens['2'] }}>
				<View testID='settings-screen-about'>
					<View
						className='border-borderColor'
						layout={{ ...boxLayout, gap: spaceTokens['2'] }}
						style={{ cornerRadius: radiusTokens['2'] }}>
						<View layout={{ gap: spaceTokens['2'] }}>
							<View
								layout={{
									flexDirection: 'row',
									gap: spaceTokens['2'],
									alignItems: 'center',
								}}
								testID='jellify-version-text'>
								<JellifyLogo size={75} />

								<View
									layout={{
										gap: spaceTokens['1'],
										flex: 1,
										justifyContent: 'center',
									}}>
									<JText
										fontSize={H4_FONT_SIZE}
										fontWeight='6'
										{...sizableTextMetrics('6', {}, H4_LINE_HEIGHT)}>
										Jellify
									</JText>
									<JText fontSize='4' fontWeight='6' {...sizableTextMetrics('4')}>
										{pkg.version}
									</JText>
									{otaVersion && (
										<JText
											fontSize='2'
											color='borderColor'
											{...sizableTextMetrics('2')}>
											{t('about.otaVersion', { version: otaVersion })}
										</JText>
									)}
								</View>
							</View>
						</View>
						{caption && (
							<JText
								fontSize='2'
								fontWeight='4'
								color='borderColor'
								italic
								{...sizableTextMetrics('2')}>
								{caption}
							</JText>
						)}

						<Separator borderColor='borderColor' />

						<View layout={linkRowLayout}>
							<AboutLink
								icon='code-tags'
								color='borderColor'
								label={t('about.source')}
								onPress={() => Linking.openURL(SOURCE_CODE_URL)}
								testID='jellify-source-link'
							/>

							<AboutLink
								icon='shield-account'
								color='borderColor'
								label={t('about.privacyPolicy')}
								onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
								testID='jellify-privacy-link'
							/>

							{!IS_FOSS_BUILD && (
								<AboutLink
									icon='cellphone-arrow-down'
									color='success'
									label={t('about.update')}
									onPress={() => downloadUpdate(true)}
								/>
							)}
						</View>

						<View layout={separatorOverflow({ gap: spaceTokens['2'] })}>
							<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
								{t('about.caughtABug')}
							</JText>
							<View layout={linkRowLayout}>
								<AboutLink
									icon='github'
									color='warning'
									label={t('about.reportIssue')}
									onPress={() =>
										Linking.openURL(
											'https://github.com/Jellify-Music/App/issues',
										)
									}
									testID='jellify-report-issue'
								/>
								<AboutLink
									icon='chat'
									color='secondary'
									label={t('about.joinDiscord')}
									onPress={() => Linking.openURL('https://discord.gg/yf8fBatktn')}
									testID='jellify-join-discord'
								/>
							</View>
						</View>
					</View>

					<View layout={{ height: spaceTokens['4'] }} />

					<View
						className='border-borderColor'
						layout={{ ...boxLayout, gap: spaceTokens['2'] }}
						style={{ cornerRadius: radiusTokens['2'] }}
						testID='jellify-wall-of-fame'>
						<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
							{t('about.wallOfFame')}
						</JText>
						<View layout={linkRowLayout}>
							<AboutLink
								icon='github'
								color='primary'
								label={t('about.sponsors')}
								onPress={() =>
									Linking.openURL(
										'https://github.com/sponsors/anultravioletaurora/',
									)
								}
								testID='jellify-sponsors-link'
							/>
							<AboutLink
								icon='patreon'
								color='danger'
								label='Patreon'
								onPress={() =>
									Linking.openURL('https://patreon.com/anultravioletaurora')
								}
								testID='jellify-patreon-link'
							/>
							<AboutLink
								icon='coffee-outline'
								color='warning'
								label='Ko-fi'
								onPress={() => Linking.openURL('https://ko-fi.com/jellify')}
								testID='jellify-ko-fi-link'
							/>
						</View>
						<SupporterList patrons={patrons} />
					</View>

					<View layout={{ height: spaceTokens['4'] }} />

					<View
						className='border-borderColor'
						layout={{ ...boxLayout, gap: spaceTokens['4'] }}
						style={{ cornerRadius: radiusTokens['2'] }}>
						<View layout={{ gap: spaceTokens['1'] }}>
							<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
								{t('about.specialThanks')}
							</JText>
							<SupporterList patrons={specialThanks} />
						</View>
					</View>
				</View>
			</ScrollViewContent>
		</ScrollView>
	)
}
