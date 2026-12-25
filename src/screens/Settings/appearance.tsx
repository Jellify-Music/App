import React from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import type { EventHandler } from '../../types/Events'
import type { Appearance, ColorPreset } from '../../types/theme'
import { FONT_FAMILIES, type FontFamily } from '../../configs/styling/fonts'

import Icon, { type MaterialDesignIconsIconName } from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import { useAppSettingsStore } from '../../stores/settings/app'
import { PRESET_PALETTES } from '../../configs/styling/themes'
import { usePressable } from '../../theme/pressable'
import type { SpringPreset } from '../../components/Global/utils/sheet'
import { sizableParagraphMetrics, sizableTextMetrics } from '../../theme/tokens'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_NAMES, LANGUAGES, type LanguageSetting } from '../../i18n/languages'
import SettingsNavRow from '../../components/Settings/components/settings-nav-row'
import AppIconSettings from '../../components/Settings/components/settings/AppIcon'
import { View } from 'unistyles'
import { shared, themed } from '../../theme/styles'

type ThemeOptionConfig = {
	value: Appearance
	icon: MaterialDesignIconsIconName
}

type ColorPresetConfig = {
	value: ColorPreset
}

const THEME_OPTIONS: ThemeOptionConfig[] = [
	{ value: 'system', icon: 'theme-light-dark' },
	{ value: 'light', icon: 'white-balance-sunny' },
	{ value: 'dark', icon: 'weather-night' },
	{ value: 'oled', icon: 'invert-colors' },
]

const COLOR_PRESET_OPTIONS: ColorPresetConfig[] = [
	{ value: 'haze' },
	{ value: 'ocean' },
	{ value: 'forest' },
	{ value: 'sunset' },
	{ value: 'peanut' },
	{ value: 'cyberpunk' },
]

const LANGUAGE_OPTIONS: LanguageSetting[] = ['system', ...LANGUAGES]

const CARD_PRESS_SCALE = 0.97
const CARD_PRESS_INSTANT: SpringPreset = { duration: 0, dampingRatio: 1 }

const cardLayout = {
	flexDirection: 'row',
	borderWidth: 1,
	padding: 10,
	alignItems: 'center',
	gap: 7,
	flex: 1,
	minWidth: '45%',
} as const

function ThemeOptionCard({
	option,
	isSelected,
	onPress,
}: {
	option: ThemeOptionConfig
	isSelected: boolean
	onPress: EventHandler
}) {
	const { t } = useTranslation()

	const press = usePressable({
		onPress,
		scale: CARD_PRESS_SCALE,
		spring: CARD_PRESS_INSTANT,
	})

	return (
		<View
			layout={cardLayout}
			style={[themed.selectable(isSelected), shared.pill]}
			gestureRecognizers={press}>
			<Icon size='7' name={option.icon} color={isSelected ? 'primary' : 'borderColor'} />
			<JText fontSize='2' fontWeight='6' {...sizableParagraphMetrics('2', { flex: 1 })}>
				{t(`settings.appearance.themes.${option.value}`)}
			</JText>
			{isSelected && <Icon size='7' name='check-circle-outline' color='primary' />}
		</View>
	)
}

function ColorPresetCard({
	preset,
	isSelected,
	onPress,
}: {
	preset: ColorPresetConfig
	isSelected: boolean
	onPress: EventHandler
}) {
	const { t } = useTranslation()

	const palette = PRESET_PALETTES[preset.value].dark

	const press = usePressable({
		onPress,
		scale: CARD_PRESS_SCALE,
		spring: CARD_PRESS_INSTANT,
	})

	return (
		<View
			layout={cardLayout}
			style={[themed.selectable(isSelected), shared.pill]}
			gestureRecognizers={press}>
			<View
				layout={{ width: 20, height: 20 }}
				style={{ cornerRadius: 10, background: palette.primary }}
			/>
			<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2', { flex: 1 })}>
				{t(`settings.appearance.colorPresets.${preset.value}`)}
			</JText>
			{isSelected && <Icon size='7' name='check-circle-outline' color='primary' />}
		</View>
	)
}

function FontOptionCard({
	family,
	isSelected,
	onPress,
}: {
	family: FontFamily
	isSelected: boolean
	onPress: EventHandler
}) {
	const { t } = useTranslation()

	const press = usePressable({
		onPress,
		scale: CARD_PRESS_SCALE,
		spring: CARD_PRESS_INSTANT,
	})

	return (
		<View
			layout={cardLayout}
			style={[themed.selectable(isSelected), shared.pill]}
			gestureRecognizers={press}
			testID={`settings-font-${family}`}>
			<Icon size='7' name='format-font' color={isSelected ? 'primary' : 'borderColor'} />
			<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2', { flex: 1 })}>
				{t(`settings.appearance.fonts.${family}`)}
			</JText>
			{isSelected && <Icon size='7' name='check-circle-outline' color='primary' />}
		</View>
	)
}

function LanguageOptionCard({
	language,
	isSelected,
	onPress,
}: {
	language: LanguageSetting
	isSelected: boolean
	onPress: EventHandler
}) {
	const { t } = useTranslation()

	const press = usePressable({
		onPress,
		scale: CARD_PRESS_SCALE,
		spring: CARD_PRESS_INSTANT,
	})

	return (
		<View
			layout={cardLayout}
			style={[themed.selectable(isSelected), shared.pill]}
			gestureRecognizers={press}
			testID={`settings-language-${language}`}>
			<Icon size='7' name='translate' color={isSelected ? 'primary' : 'borderColor'} />
			<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2', { flex: 1 })}>
				{language === 'system'
					? t('settings.appearance.deviceLanguage')
					: LANGUAGE_NAMES[language]}
			</JText>
			{isSelected && <Icon size='7' name='check-circle-outline' color='primary' />}
		</View>
	)
}

export default function AppearanceScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const {
		theme: themeSetting,
		setTheme: setThemeSetting,
		colorPreset,
		setColorPreset,
		fontFamily,
		setFontFamily,
		language,
		setLanguage,
		hideRunTimes,
		setHideRunTimes,
		hideItemIndicators,
		setHideItemIndicators,
	} = useAppSettingsStore()

	return (
		<View style={themed.screen} testID='settings-screen-appearance'>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
					<View layout={{ padding: 18, gap: 32 }}>
						<View layout={{ gap: 13 }}>
							<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
								{t('settings.appearance.theme')}
							</JText>
							<View
								layout={{
									flexDirection: 'row',
									flexWrap: 'wrap',
									gap: 7,
								}}>
								{THEME_OPTIONS.map((option) => (
									<ThemeOptionCard
										key={option.value}
										option={option}
										isSelected={themeSetting === option.value}
										onPress={() => setThemeSetting(option.value)}
									/>
								))}
							</View>
						</View>

						<View layout={{ gap: 13 }}>
							<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
								{t('settings.appearance.colorScheme')}
							</JText>
							<View
								layout={{
									flexDirection: 'row',
									flexWrap: 'wrap',
									gap: 7,
								}}>
								{COLOR_PRESET_OPTIONS.map((preset) => (
									<ColorPresetCard
										key={preset.value}
										preset={preset}
										isSelected={colorPreset === preset.value}
										onPress={() => setColorPreset(preset.value)}
									/>
								))}
							</View>
						</View>

						<View layout={{ gap: 13 }}>
							<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
								{t('settings.appearance.font')}
							</JText>
							<View
								layout={{
									flexDirection: 'row',
									flexWrap: 'wrap',
									gap: 7,
								}}>
								{FONT_FAMILIES.map((family) => (
									<FontOptionCard
										key={family}
										family={family}
										isSelected={fontFamily === family}
										onPress={() => setFontFamily(family)}
									/>
								))}
							</View>
						</View>

						<View layout={{ gap: 13 }}>
							<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
								{t('settings.appearance.language')}
							</JText>
							<View
								layout={{
									flexDirection: 'row',
									flexWrap: 'wrap',
									gap: 7,
								}}>
								{LANGUAGE_OPTIONS.map((option) => (
									<LanguageOptionCard
										key={option}
										language={option}
										isSelected={language === option}
										onPress={() => setLanguage(option)}
									/>
								))}
							</View>
						</View>

						<AppIconSettings />

						{/* The row has its own side margin */}
						<View layout={{ marginHorizontal: -13 }}>
							<SettingsNavRow
								testID='settings-nav-artist-page'
								title={t('settings.artistPage.title')}
								icon='account-music'
								route='ArtistPage'
							/>
						</View>

						<View
							layout={{
								flexDirection: 'row',
								alignItems: 'center',
								justifyContent: 'space-between',
							}}>
							<View layout={{ flex: 1 }}>
								<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
									{t('settings.appearance.hideRuntimes')}
								</JText>
								<JText
									fontSize='2'
									color='borderColor'
									{...sizableTextMetrics('2')}>
									{t('settings.appearance.hideRuntimesDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								checked={hideRunTimes}
								onCheckedChange={setHideRunTimes}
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
								<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
									{t('settings.appearance.hideCardIndicators')}
								</JText>
								<JText
									fontSize='2'
									color='borderColor'
									{...sizableTextMetrics('2')}>
									{t('settings.appearance.hideCardIndicatorsDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								checked={hideItemIndicators}
								onCheckedChange={setHideItemIndicators}
								size='2'
							/>
						</View>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
