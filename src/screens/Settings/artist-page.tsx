import React from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { View } from 'unistyles'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import JText from '../../components/Global/components/text'
import RadioGroup from '../../components/Global/components/radio-group'
import { RadioGroupItemWithLabel } from '../../components/Global/utils/radio-group-item-with-label'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import SettingsSection from '../../components/Settings/components/settings-section'
import { useArtistPageSettingsStore } from '../../stores/settings/artist-page'
import {
	DISCOGRAPHY_ORDERS,
	FAVORITES_LIMIT_OPTIONS,
	HIDEABLE_SECTIONS,
	NEW_RELEASE_DAYS_OPTIONS,
	POPULAR_LIMIT_OPTIONS,
	RELEASE_LAYOUTS,
	RELEASES_LIMIT_OPTIONS,
	type DiscographyOrder,
	type ReleaseLayout,
} from '../../configs/artist-page'
import type { ArtistTab } from '../../components/Artist/tabs'
import { sizableTextMetrics } from '../../theme/tokens'
import { themed } from '../../theme/styles'

const DEFAULT_TABS: ArtistTab[] = ['home', 'discography', 'tracks', 'playlists', 'info']

function Label({ title, description }: { title: string; description?: string }) {
	return (
		<View layout={{ gap: 2 }}>
			<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
				{title}
			</JText>
			{description && (
				<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
					{description}
				</JText>
			)}
		</View>
	)
}

function SwitchRow({
	title,
	description,
	checked,
	onCheckedChange,
	testID,
}: {
	title: string
	description?: string
	checked: boolean
	onCheckedChange: (value: boolean) => void
	testID: string
}) {
	return (
		<View layout={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
			<View layout={{ flex: 1 }}>
				<Label title={title} {...(description ? { description } : {})} />
			</View>
			<SwitchWithLabel
				checked={checked}
				onCheckedChange={onCheckedChange}
				size='2'
				testID={testID}
			/>
		</View>
	)
}

function Choice<T extends string | number>({
	title,
	description,
	value,
	options,
	label,
	onChange,
}: {
	/** Left out where the card's own title says it. */
	title?: string
	description?: string
	value: T
	options: T[]
	label: (option: T) => string
	onChange: (option: T) => void
}) {
	return (
		<View layout={{ gap: 7 }}>
			{title && <Label title={title} {...(description ? { description } : {})} />}
			<RadioGroup
				value={String(value)}
				onValueChange={(chosen) =>
					onChange(options.find((option) => String(option) === chosen)!)
				}
				gap={7}>
				{options.map((option) => (
					<RadioGroupItemWithLabel
						key={option}
						size='3'
						value={String(option)}
						label={label(option)}
					/>
				))}
			</RadioGroup>
		</View>
	)
}

export default function ArtistPageScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const settings = useArtistPageSettingsStore()
	const { setArtistPageSetting: set, setSectionShown } = settings

	return (
		<View style={themed.screen} testID='settings-screen-artist-page'>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
					<SettingsSection
						title={t('settings.artistPage.homeSections')}
						icon='view-agenda-outline'
						defaultExpanded>
						{HIDEABLE_SECTIONS.map((section) => (
							<SwitchRow
								key={section}
								testID={`settings-artist-section-${section}`}
								title={
									section === 'newRelease'
										? t('artist.newRelease')
										: section === 'similar'
											? t('settings.artistPage.similarArtists')
											: t(`artist.sections.${section}`)
								}
								checked={!settings.hiddenSections.includes(section)}
								onCheckedChange={(shown) => setSectionShown(section, shown)}
							/>
						))}
						<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
							{t('settings.artistPage.needsPlugin')}
						</JText>
						<SwitchRow
							testID='settings-artist-logo'
							title={t('settings.artistPage.showLogo')}
							description={t('settings.artistPage.showLogoDescription')}
							checked={settings.showLogo}
							onCheckedChange={(shown) => set('showLogo', shown)}
						/>
					</SettingsSection>

					<SettingsSection
						title={t('settings.artistPage.releases')}
						icon='album'
						defaultExpanded>
						<Choice<ReleaseLayout>
							title={t('settings.artistPage.layout')}
							description={t('settings.artistPage.layoutDescription')}
							value={settings.releaseLayout}
							options={RELEASE_LAYOUTS}
							label={(option) => t(`settings.artistPage.layouts.${option}`)}
							onChange={(option) => set('releaseLayout', option)}
						/>
						<Choice<DiscographyOrder>
							title={t('settings.artistPage.order')}
							value={settings.discographyOrder}
							options={DISCOGRAPHY_ORDERS}
							label={(option) => t(`settings.artistPage.orders.${option}`)}
							onChange={(option) => set('discographyOrder', option)}
						/>
						<Choice<number>
							title={t('settings.artistPage.newReleaseCutoff')}
							description={t('settings.artistPage.newReleaseCutoffDescription')}
							value={settings.newReleaseDays}
							options={NEW_RELEASE_DAYS_OPTIONS}
							label={(count) => t('settings.artistPage.days', { count })}
							onChange={(days) => set('newReleaseDays', days)}
						/>
					</SettingsSection>

					<SettingsSection
						title={t('settings.artistPage.showMore')}
						icon='unfold-more-horizontal'>
						<Choice<number>
							title={t('artist.sections.favoriteTracks')}
							value={settings.favoritesLimit}
							options={FAVORITES_LIMIT_OPTIONS}
							label={String}
							onChange={(limit) => set('favoritesLimit', limit)}
						/>
						<Choice<number>
							title={t('artist.sections.popular')}
							value={settings.popularLimit}
							options={POPULAR_LIMIT_OPTIONS}
							label={String}
							onChange={(limit) => set('popularLimit', limit)}
						/>
						<Choice<number>
							title={t('settings.artistPage.releases')}
							value={settings.releasesLimit}
							options={RELEASES_LIMIT_OPTIONS}
							label={String}
							onChange={(limit) => set('releasesLimit', limit)}
						/>
					</SettingsSection>

					<SettingsSection title={t('settings.artistPage.defaultTab')} icon='tab'>
						<Choice<ArtistTab>
							value={settings.defaultTab}
							options={DEFAULT_TABS}
							label={(tab) => t(`artist.tabs.${tab}`)}
							onChange={(tab) => set('defaultTab', tab)}
						/>
					</SettingsSection>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
