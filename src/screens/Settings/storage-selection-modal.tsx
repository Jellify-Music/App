import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Separator, { separatorOverflow } from '../../components/Global/components/separator'
import Spinner from '../../components/Global/components/spinner'
import useDownloads from '../../hooks/downloads'
import { useStorageContext } from '../../providers/Storage'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'
import { formatBytes } from '../../utils/formatting/bytes'
import { useDeletionToast } from '../../utils/toasts/deletion-toast'
import { sizableTextMetrics } from '../../theme/tokens'
import i18n from '../../i18n'
import type { NativeStackNavigationProp } from '../types'
import type { SettingsStackParamList } from './types'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

const formatSavedAt = (timestamp: number) => {
	const parsedDate = new Date(timestamp)
	if (Number.isNaN(parsedDate.getTime())) return i18n.t('storage.unknownSaveDate')
	return parsedDate.toLocaleDateString(i18n.language, {
		month: 'short',
		day: 'numeric',
	})
}

const CARD_LAYOUT = { borderWidth: 1 } as const
const CARD_STYLE = { cornerRadius: 16 } as const
const textMetrics = sizableTextMetrics('2')

function Card({
	children,
	flex,
	padding,
}: {
	children: React.ReactNode
	flex?: number
	padding?: number
}): React.JSX.Element {
	return (
		<View
			layout={{
				...CARD_LAYOUT,
				...(flex === undefined ? {} : { flex }),
				...(padding === undefined ? {} : { padding }),
			}}
			style={[themed.background('background'), themed.border('borderColor'), CARD_STYLE]}>
			{children}
		</View>
	)
}

export default function StorageSelectionModal(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	const { data: downloads } = useDownloads()

	const { selection, deleteSelection, clearSelection, isDeleting } = useStorageContext()
	const showDeletionToast = useDeletionToast()
	const bottom = useSheetBottomInset()

	const selectedDownloads = downloads?.filter((download) => selection[download.trackId]) ?? []

	const selectedBytes = selectedDownloads.reduce(
		(total, download) => total + download.fileSize,
		0,
	)

	const handleDelete = async () => {
		await deleteSelection()
		showDeletionToast(t('storage.deletedDownloads', { count: selectedDownloads.length }), 0)
		navigation.goBack()
	}

	const handleClose = () => {
		navigation.goBack()
	}

	const hasSelection = selectedDownloads.length > 0

	return (
		<View
			style={themed.background('background')}
			layout={{
				flex: 1,
				padding: 18,
				paddingBottom: bottom + 16,
				gap: 18,
			}}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
				}}>
				<Button
					variant='outlined'
					icon={<Icon name='chevron-left' color='color' />}
					onPress={handleClose}>
					{t('common.close')}
				</Button>
				<JText fontSize='2' fontWeight='6' {...textMetrics}>
					{t('storage.reviewSelection')}
				</JText>
				<Button
					variant='outlined'
					icon={<Icon name='broom' color='color' />}
					onPress={clearSelection}
					disabled={!hasSelection}>
					{t('common.clear')}
				</Button>
			</View>

			{hasSelection ? (
				<View layout={{ gap: 18, flex: 1 }}>
					<Card padding={18}>
						<JText fontSize='2' fontWeight='6' {...textMetrics}>
							{formatBytes(selectedBytes)}
						</JText>
						<JText fontSize='2' color='borderColor' {...textMetrics}>
							{t('storage.readyToRemove', { count: selectedDownloads.length })}
						</JText>
					</Card>

					<Card flex={1}>
						<ScrollView layout={{ flex: 1 }}>
							<ScrollViewContent>
								{selectedDownloads.map((download, index) => (
									<View key={download.trackId}>
										<View
											layout={{
												padding: 13,
												gap: 2,
											}}>
											<JText fontSize='2' fontWeight='6' {...textMetrics}>
												{download.originalTrack.title ??
													t('placeholders.unknownTrack')}
											</JText>
											<JText
												fontSize='2'
												color='borderColor'
												{...textMetrics}>
												{`${download.originalTrack.album} · ${formatBytes(download.fileSize)}`}
											</JText>
											<JText
												fontSize='2'
												color='borderColor'
												{...textMetrics}>
												{t('storage.savedAt', {
													date: formatSavedAt(download.downloadedAt),
												})}
											</JText>
										</View>
										{index < selectedDownloads.length - 1 && (
											<Separator
												borderColor='backgroundFocus'
												layout={separatorOverflow()}
											/>
										)}
									</View>
								))}
							</ScrollViewContent>
						</ScrollView>
					</Card>

					<Button
						icon={isDeleting ? <Spinner /> : <Icon name='delete' color='danger' />}
						onPress={handleDelete}
						disabled={isDeleting}
						backgroundColor='danger'>
						<JText fontSize='2' fontWeight='6' color='background' {...textMetrics}>
							{t('storage.deleteDownloads')}
						</JText>
					</Button>
				</View>
			) : (
				<Card padding={18}>
					<JText fontSize='2' fontWeight='6' {...textMetrics}>
						{t('storage.noneSelected')}
					</JText>
					<JText fontSize='2' color='borderColor' {...textMetrics}>
						{t('storage.noneSelectedHint')}
					</JText>
				</Card>
			)}
		</View>
	)
}
