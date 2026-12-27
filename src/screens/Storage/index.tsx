import React, { type ReactNode, useEffect } from 'react'
import { type ViewProps } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { Alert } from 'app-alert'
import { useTranslation } from 'react-i18next'
import { useNavigation } from 'nitro-ui-navigation'
import { useDownloadProgress, type DownloadedTrack, type DownloadProgress } from 'nitro-ui-player'
import Icon, { iconGlyphSize } from '../../components/Global/components/icon'
import RecycledList from '../../components/Global/components/Lists/recycled-list'
import RadioGroup from '../../components/Global/components/radio-group'
import Spinner from '../../components/Global/components/spinner'
import JText from '../../components/Global/components/text'
import Button from '../../components/Global/utils/button'
import { RemoteImage } from '../../components/Global/utils/remote-image'
import { RadioGroupItemWithLabel } from '../../components/Global/utils/radio-group-item-with-label'
import { SwitchWithLabel } from '../../components/Global/utils/switch-with-label'
import SettingsSection from '../../components/Settings/components/settings-section'
import useDownloads from '../../hooks/downloads'
import { useDeleteDownloads } from '../../hooks/downloads/mutations'
import useHasSdCard from '../../hooks/downloads/use-has-sd-card'
import { useStorageContext } from '../../providers/Storage'
import useDownloadMoveStore from '../../stores/downloads/move'
import type { NativeStackNavigationProp, RootStackParamList } from '../types'
import { applyDownloadSettings } from '../../services/storage/downloads'
import {
	type DownloadLocation,
	useAutoDownload,
	useDownloadLocation,
	useDownloadQuality,
} from '../../stores/settings/usage'
import { usePressable } from '../../theme/pressable'
import { bodyLineHeights, fontSizeTokens, sizableTextMetrics } from '../../theme/tokens'
import type { DownloadQuality } from '../../enums/audio-quality'
import { formatBytes } from '../../utils/formatting/bytes'
import { useDeletionToast } from '../../utils/toasts/deletion-toast'
import type { EventHandler } from '../../types/Events'
import { View } from 'unistyles'
import { FULL_RADIUS, themed } from '../../theme/styles'

const getDownloadSize = (download: DownloadedTrack) => download.fileSize ?? 0

const toArtworkUrl = (path: string) => (path.includes('://') ? path : `file://${path}`)

const BORDERED = { borderWidth: 1 } as const

const CLEAR_ICON = iconGlyphSize(fontSizeTokens['8'])
const CLEAR_BUTTON_CONTENT = 34 - 2 * (1 + 2)
const CLEAR_ICON_OVERFLOW = (CLEAR_ICON.width - CLEAR_BUTTON_CONTENT) / 2

function ClearDownloadIcon(): React.JSX.Element {
	return (
		<View
			layout={{
				width: CLEAR_BUTTON_CONTENT,
				height: CLEAR_BUTTON_CONTENT,
				marginLeft: -CLEAR_ICON_OVERFLOW,
				marginRight: CLEAR_ICON_OVERFLOW,
				alignItems: 'flex-start',
				overflow: 'hidden',
			}}>
			<Icon name='broom' color='warning' layout={CLEAR_ICON} />
		</View>
	)
}

function Card({
	children,
	layout,
	radius,
}: {
	children: ReactNode
	layout: ViewProps['layout']
	radius: number
}): React.JSX.Element {
	return (
		<View
			layout={{ ...BORDERED, ...layout }}
			style={[
				themed.background('background75'),
				themed.border('borderColor'),
				{ cornerRadius: radius },
			]}>
			{children}
		</View>
	)
}

export default function StorageManagementScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { summary, selection, toggleSelection, clearSelection, refresh } = useStorageContext()

	const { data: downloads } = useDownloads()

	const { progressList } = useDownloadProgress()

	const { mutateAsync: deleteDownloads } = useDeleteDownloads()

	const [autoDownload, setAutoDownload] = useAutoDownload()
	const [downloadQuality, setDownloadQuality] = useDownloadQuality()
	const [downloadLocation] = useDownloadLocation()
	const moving = useDownloadMoveStore((state) => !!state.progress)
	const sdCardAvailable = useHasSdCard()
	const savesToSdCard = sdCardAvailable && downloadLocation === 'sd-card'

	useEffect(() => {
		applyDownloadSettings()
		void refresh()
	}, [savesToSdCard, moving])

	const insets = useWindowSafeAreaInsets()

	const showDeletionToast = useDeletionToast()

	const sortedDownloads = !downloads
		? []
		: [...downloads].sort(
				(a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime(),
			)

	const selectedIds = Object.entries(selection)
		.filter(([, isSelected]) => isSelected)
		.map(([id]) => id)
	const selectedIdSet = new Set(selectedIds)

	const selectedBytes =
		!selectedIds.length || !downloads
			? 0
			: downloads.reduce((total, download) => {
					return selectedIdSet.has(download.trackId)
						? total + getDownloadSize(download)
						: total
				}, 0)

	const handleDeleteSingle = (download: DownloadedTrack) =>
		deleteDownloads([download.trackId]).then(() =>
			showDeletionToast(
				t('storage.removedTrack', {
					name: download.originalTrack.title ?? t('storage.track'),
				}),
				download.fileSize ?? 0,
			),
		)

	const handleDeleteAll = () =>
		Alert.alert(t('storage.clearAllTitle'), t('storage.clearAllMessage'), [
			{ text: t('common.cancel'), style: 'cancel' },
			{
				text: t('storage.clearAll'),
				style: 'destructive',
				onPress: () => {
					if (!downloads) return
					const allIds = downloads.map((d) => d.trackId)
					const totalBytes = downloads.reduce(
						(total, download) => total + getDownloadSize(download),
						0,
					)
					void deleteDownloads(allIds).then(() =>
						showDeletionToast(
							t('storage.removedDownloads', { count: allIds.length }),
							totalBytes,
						),
					)
				},
			},
		])

	const handleDeleteSelection = () =>
		Alert.alert(
			t('storage.clearSelectedTitle'),
			t('storage.clearSelectedMessage', { count: selectedIds.length }),
			[
				{ text: t('common.cancel'), style: 'cancel' },
				{
					text: t('common.clear'),
					style: 'destructive',
					onPress: () => {
						void deleteDownloads(selectedIds).then(() => {
							showDeletionToast(
								t('storage.removedDownloads', { count: selectedIds.length }),
								selectedBytes,
							)
							clearSelection()
						})
					},
				},
			],
		)

	const header = (
		<View layout={{ gap: 18 }}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
				}}>
				{selectedIds.length > 0 && (
					<Card
						layout={{
							paddingHorizontal: 13,
							paddingVertical: 7,
							borderWidth: 0,
						}}
						radius={FULL_RADIUS}>
						<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
							{t('storage.selectedCount', { count: selectedIds.length })}
						</JText>
					</Card>
				)}
			</View>
			<StorageSummaryCard
				summary={summary}
				savesToSdCard={savesToSdCard}
				onRefresh={() => {
					void refresh()
				}}
				activeDownloadsCount={progressList ? Object.keys(progressList).length : 0}
				activeDownloads={progressList}
				onDeleteAll={handleDeleteAll}
			/>
			<DownloadSettingsSection
				autoDownload={autoDownload}
				setAutoDownload={setAutoDownload}
				downloadQuality={downloadQuality}
				setDownloadQuality={setDownloadQuality}
				sdCardAvailable={sdCardAvailable}
				downloadLocation={downloadLocation}
			/>
			<DownloadsSectionHeading count={downloads?.length ?? 0} />
			{selectedIds.length > 0 && (
				<SelectionReviewBanner
					selectedCount={selectedIds.length}
					selectedBytes={selectedBytes}
					onDelete={handleDeleteSelection}
					onClear={clearSelection}
				/>
			)}
		</View>
	)

	return (
		<View style={themed.screen} testID='settings-screen-storage'>
			<RecycledList<DownloadedTrack>
				layout={{ flex: 1 }}
				data={sortedDownloads}
				keyExtractor={(item, index) =>
					item.trackId ?? item.originalTrack.url ?? item.originalTrack.title ?? `${index}`
				}
				contentPadding={{
					top: 16,
					left: 16,
					right: 16,
					bottom: insets.bottom + 48,
				}}
				ListHeaderComponent={header}
				ListEmptyComponent={
					<EmptyState
						onRefresh={() => {
							void refresh()
						}}
					/>
				}
				renderItem={({ item }) => (
					<DownloadRow
						download={item}
						isSelected={Boolean(selection[item.trackId])}
						onToggle={() => toggleSelection(item.trackId)}
						onDelete={() => {
							void handleDeleteSingle(item)
						}}
					/>
				)}
			/>
		</View>
	)
}

const StorageSummaryCard = ({
	summary,
	savesToSdCard,
	onRefresh,
	onDeleteAll,
}: {
	summary: ReturnType<typeof useStorageContext>['summary']
	savesToSdCard: boolean
	onRefresh: EventHandler
	activeDownloadsCount: number
	activeDownloads: DownloadProgress[] | undefined
	onDeleteAll: EventHandler
}) => {
	const { t } = useTranslation()

	return (
		<Card layout={{ padding: 18, borderWidth: 2 }} radius={16}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
					marginBottom: 13,
				}}>
				<JText
					fontSize='2'
					fontWeight='6'
					{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
					{t('storage.overview')}
				</JText>
				<View layout={{ flexDirection: 'row', gap: 7 }}>
					<Icon
						size='6'
						name='refresh'
						color='color'
						onPress={onRefresh}
						accessibilityLabel={t('storage.refreshOverview')}
					/>
					<Button
						backgroundColor='warning'
						borderColor='warning'
						onPress={onDeleteAll}
						icon={<Icon name='broom' color='background' size='7' />}>
						<JText
							fontSize='2'
							fontWeight='6'
							color='background'
							{...sizableTextMetrics('2')}>
							{t('storage.clearAll')}
						</JText>
					</Button>
				</View>
			</View>
			{summary ? (
				<View layout={{ gap: 18 }}>
					<View layout={{ gap: 2 }}>
						<JText
							fontSize='2'
							fontWeight='8'
							{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
							{formatBytes(summary.usedByDownloads)}
						</JText>
						<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
							{t(savesToSdCard ? 'storage.usageSdCard' : 'storage.usage', {
								free: formatBytes(summary.freeSpace),
							})}
						</JText>
					</View>
					<View layout={{ gap: 7 }}>
						<ProgressBar progress={summary.usedPercentage} />
						<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
							{t('storage.downloadCount', { count: summary.downloadCount })}
						</JText>
					</View>
					<StatGrid summary={summary} />
				</View>
			) : (
				<View layout={{ gap: 7, alignItems: 'flex-start' }}>
					<Spinner />
					<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
						{t('storage.calculating')}
					</JText>
				</View>
			)}
		</Card>
	)
}

const ProgressBar = ({ progress }: { progress: number }) => (
	<View layout={{ height: 10 }} style={[themed.background('background75'), { cornerRadius: 50 }]}>
		<View
			layout={{
				height: 10,
				width: `${Math.min(1, Math.max(0, progress)) * 100}%`,
			}}
			style={[themed.background('primary'), { cornerRadius: 50 }]}
		/>
	</View>
)

const DownloadRow = ({
	download,
	isSelected,
	onToggle,
	onDelete,
}: {
	download: DownloadedTrack
	isSelected: boolean
	onToggle: EventHandler
	onDelete: EventHandler
}) => {
	const { t } = useTranslation()

	const press = usePressable({ onPress: onToggle })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				padding: 13,
				gap: 13,
			}}
			style={{ cornerRadius: 9 }}
			gestureRecognizers={press}>
			<Icon
				name={isSelected ? 'check-circle-outline' : 'circle-outline'}
				color={isSelected ? 'color' : 'borderColor'}
			/>

			{download.localArtworkPath ? (
				<RemoteImage
					url={toArtworkUrl(download.localArtworkPath)}
					layout={{ width: 50, height: 50 }}
					style={{ cornerRadius: 5 }}
				/>
			) : (
				<View
					layout={{
						width: 50,
						height: 50,
						alignItems: 'center',
						justifyContent: 'center',
					}}
					style={[themed.background('background75'), { cornerRadius: 5 }]}>
					<Icon name='music-note' color='color' />
				</View>
			)}

			<View layout={{ flex: 1, gap: 2 }}>
				<JText fontSize='4' fontWeight='6' {...sizableTextMetrics('4')}>
					{download.originalTrack.title ?? t('placeholders.unknownTrack')}
				</JText>
				<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
					{`${download.originalTrack.album ?? t('placeholders.unknownAlbum')} · ${formatBytes(getDownloadSize(download))}`}
				</JText>
			</View>
			<Button
				size='sm'
				circular
				backgroundColor='transparent'
				hitSlop={10}
				icon={<ClearDownloadIcon />}
				onPress={onDelete}
				accessibilityLabel={t('storage.clearDownload')}
			/>
		</View>
	)
}

const EmptyState = ({ onRefresh }: { onRefresh: () => void }) => {
	const { t } = useTranslation()

	return (
		<View
			layout={{
				padding: 32,
				alignItems: 'center',
				gap: 13,
			}}>
			<JText
				fontSize='6'
				fontWeight='6'
				{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}>
				{t('storage.empty')}
			</JText>
			<JText fontSize='2' color='borderColor' textAlign='center' {...sizableTextMetrics('2')}>
				{t('storage.emptyHint')}
			</JText>
			<Button
				borderColor='borderColor'
				backgroundColor='background'
				onPress={onRefresh}
				icon={<Icon name='refresh' color='borderColor' />}>
				{t('common.refresh')}
			</Button>
		</View>
	)
}

const SelectionReviewBanner = ({
	selectedCount,
	selectedBytes,
	onDelete,
	onClear,
}: {
	selectedCount: number
	selectedBytes: number
	onDelete: EventHandler
	onClear: EventHandler
}) => {
	const { t } = useTranslation()

	return (
		<Card layout={{ padding: 13 }} radius={16}>
			<View layout={{ gap: 13 }}>
				<View
					layout={{
						flexDirection: 'row',
						justifyContent: 'space-between',
						alignItems: 'center',
					}}>
					<View>
						<JText
							fontSize='2'
							fontWeight='6'
							{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
							{t('storage.readyToCleanUp')}
						</JText>
						<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
							{t('storage.selectionSummary', {
								count: selectedCount,
								size: formatBytes(selectedBytes),
							})}
						</JText>
					</View>
					<Button
						borderColor='borderColor'
						backgroundColor='background'
						onPress={onClear}>
						{t('common.clear')}
					</Button>
				</View>
				<Button
					size='sm'
					borderColor='warning'
					color='warning'
					icon={<Icon size='7' name='broom' color='warning' />}
					onPress={onDelete}>
					<JText fontSize='2' fontWeight='6' color='warning' {...sizableTextMetrics('2')}>
						{t('storage.clearSize', { size: formatBytes(selectedBytes) })}
					</JText>
				</Button>
			</View>
		</Card>
	)
}

const DownloadsSectionHeading = ({ count }: { count: number }) => {
	const { t } = useTranslation()

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				justifyContent: 'space-between',
			}}>
			<JText fontSize='2' {...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
				{t('storage.offlineLibrary')}
			</JText>
			<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
				{t('storage.cachedCount', { count })}
			</JText>
		</View>
	)
}

const StatGrid = ({
	summary,
}: {
	summary: NonNullable<ReturnType<typeof useStorageContext>['summary']>
}) => {
	const { t } = useTranslation()

	return (
		<View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 13 }}>
			<StatChip label={t('storage.audioFiles')} value={formatBytes(summary.audioBytes)} />
		</View>
	)
}

const StatChip = ({ label, value }: { label: string; value: string }) => (
	<View
		layout={{
			flexGrow: 1,
			minWidth: 110,
			borderWidth: 1,
			padding: 13,
		}}
		style={[
			themed.background('background'),
			themed.border('borderColor'),
			{ cornerRadius: 9 },
		]}>
		<JText
			fontSize='2'
			fontWeight='8'
			{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
			{value}
		</JText>
		<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
			{label}
		</JText>
	</View>
)

const DownloadLocationRow = ({ location }: { location: DownloadLocation }) => {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

	const progress = useDownloadMoveStore((state) => state.progress)

	const press = usePressable({
		onPress: () => navigation.navigate('DownloadLocation'),
		opacity: 0.7,
	})

	return (
		<View
			testID='download-location'
			layout={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}
			gestureRecognizers={press}>
			<View layout={{ flex: 1 }}>
				<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
					{t('storage.downloadLocation')}
				</JText>
				<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
					{progress
						? t('storage.moving', progress)
						: t('storage.downloadLocationDescription')}
				</JText>
			</View>
			<JText fontSize='2' fontWeight='6' color='primary' {...sizableTextMetrics('2')}>
				{t(location === 'sd-card' ? 'storage.locationSdCard' : 'storage.locationDevice')}
			</JText>
			<Icon name='chevron-right' color='borderColor' size='7' />
		</View>
	)
}

const DownloadSettingsSection = ({
	autoDownload,
	setAutoDownload,
	downloadQuality,
	setDownloadQuality,
	sdCardAvailable,
	downloadLocation,
}: {
	autoDownload: boolean
	setAutoDownload: (value: boolean) => void
	downloadQuality: DownloadQuality
	setDownloadQuality: (value: DownloadQuality) => void
	sdCardAvailable: boolean
	downloadLocation: DownloadLocation
}) => {
	const { t } = useTranslation()

	return (
		<SettingsSection
			title={t('storage.downloadSettings')}
			icon='cog'
			iconColor='primary'
			defaultExpanded>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
				}}>
				<View layout={{ flex: 1 }}>
					<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
						{t('storage.autoDownload')}
					</JText>
					<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
						{t('storage.autoDownloadDescription')}
					</JText>
				</View>
				<SwitchWithLabel
					checked={autoDownload}
					onCheckedChange={setAutoDownload}
					size='2'
				/>
			</View>

			{sdCardAvailable && <DownloadLocationRow location={downloadLocation} />}

			<View>
				<JText
					fontSize='2'
					fontWeight='6'
					{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
					{t('storage.downloadQuality')}
				</JText>
				<JText
					fontSize='2'
					color='borderColor'
					{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
					{t('storage.downloadQualityDescription')}
				</JText>
				<View layout={{ marginTop: 7 }}>
					<RadioGroup
						gap={13}
						value={downloadQuality}
						onValueChange={(value) => setDownloadQuality(value as DownloadQuality)}>
						<RadioGroupItemWithLabel
							size='3'
							value='original'
							label={t('settings.quality.original')}
						/>
						<RadioGroupItemWithLabel
							size='3'
							value='high'
							label={t('settings.quality.high')}
						/>
						<RadioGroupItemWithLabel
							size='3'
							value='medium'
							label={t('settings.quality.medium')}
						/>
						<RadioGroupItemWithLabel
							size='3'
							value='low'
							label={t('settings.quality.low')}
						/>
					</RadioGroup>
				</View>
			</View>
		</SettingsSection>
	)
}
