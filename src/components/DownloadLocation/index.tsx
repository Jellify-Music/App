import { useEffect, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { Alert } from 'app-alert'
import { getFreeSpaceSync } from 'app-downloadstorage'
import { useTranslation } from 'react-i18next'
import RadioGroup from '../Global/components/radio-group'
import SheetContent, { useNativeSheetBottomInset } from '../Global/components/sheet-content'
import JText from '../Global/components/text'
import Button from '../Global/utils/button'
import { CheckboxWithLabel } from '../Global/utils/checkbox-with-label'
import { RadioGroupItemWithLabel } from '../Global/utils/radio-group-item-with-label'
import useDownloads from '../../hooks/downloads'
import useHasSdCard from '../../hooks/downloads/use-has-sd-card'
import {
	downloadsToMove,
	getSdCardMusicDirectory,
	totalSize,
} from '../../services/storage/location'
import {
	saveDownloadLocation,
	type SaveLocationResult,
} from '../../services/storage/move-downloads'
import useDownloadMoveStore from '../../stores/downloads/move'
import { type DownloadLocation, useDownloadLocation } from '../../stores/settings/usage'
import { bodyLineHeights, sizableTextMetrics } from '../../theme/tokens'
import { formatBytes } from '../../utils/formatting/bytes'

/**
 * Chooses between the device and the SD card for downloads. A native sheet on the root stack;
 * nothing changes until Save is pressed.
 */
export default function DownloadLocationSheet(): React.JSX.Element {
	const { t } = useTranslation()
	const navigation = useNavigation()
	const bottom = useNativeSheetBottomInset()

	const [currentLocation] = useDownloadLocation()
	const [location, setLocation] = useState<DownloadLocation>(currentLocation)
	const [moveExisting, setMoveExisting] = useState(true)
	const [saving, setSaving] = useState(false)

	const sdCardAvailable = useHasSdCard()
	const progress = useDownloadMoveStore((state) => state.progress)
	const { data: downloads } = useDownloads()

	const pending = downloadsToMove(downloads ?? [], location)
	const busy = saving || !!progress
	const changesNothing = location === currentLocation && !(moveExisting && pending.length)

	// The card was taken out while the sheet was open
	useEffect(() => {
		if (!sdCardAvailable) navigation.goBack()
	}, [sdCardAvailable])

	const explain = (result: SaveLocationResult) => {
		switch (result.status) {
			case 'no-card':
				return Alert.alert(t('storage.moveNoCardTitle'), t('storage.moveNoCardMessage'))
			case 'downloads-active':
				return Alert.alert(t('storage.moveBusyTitle'), t('storage.moveBusyMessage'))
			case 'no-space':
				return Alert.alert(
					t('storage.moveNoSpaceTitle'),
					t('storage.moveNoSpaceMessage', {
						needed: formatBytes(result.needed),
						free: formatBytes(result.free),
					}),
				)
			case 'failed':
				return Alert.alert(
					t('storage.moveFailedTitle'),
					t('storage.moveFailedMessage', result),
				)
		}
	}

	const save = async () => {
		setSaving(true)
		const result = await saveDownloadLocation(location, moveExisting)
		setSaving(false)

		if (result.status !== 'saved') explain(result)
		else if (navigation.isFocused()) navigation.goBack()
	}

	const freeSpace = (directory?: string) =>
		t('storage.locationFree', { size: formatBytes(getFreeSpaceSync(directory)) })

	return (
		<SheetContent>
			<View layout={{ paddingHorizontal: 8, paddingBottom: bottom + 16, gap: 18 }}>
				<JText
					fontSize='4'
					fontWeight='6'
					textAlign='center'
					{...sizableTextMetrics('4', undefined, bodyLineHeights['4'])}>
					{t('storage.downloadLocation')}
				</JText>

				<RadioGroup
					gap={13}
					value={location}
					onValueChange={(value) => {
						if (!busy) setLocation(value as DownloadLocation)
					}}>
					<RadioGroupItemWithLabel
						size='3'
						value='device'
						icon='cellphone'
						label={t('storage.locationDevice')}
						description={freeSpace()}
					/>
					<RadioGroupItemWithLabel
						size='3'
						value='sd-card'
						icon='sd'
						label={t('storage.locationSdCard')}
						description={freeSpace(getSdCardMusicDirectory())}
					/>
				</RadioGroup>

				{/* Always this tall: the sheet keeps the height it opens with */}
				<View layout={{ height: 26, justifyContent: 'center' }}>
					{progress ? (
						<JText
							fontSize='2'
							color='borderColor'
							textAlign='center'
							{...sizableTextMetrics('2')}>
							{t('storage.moving', progress)}
						</JText>
					) : pending.length ? (
						<CheckboxWithLabel
							id='move-downloads'
							label={t('storage.moveExisting', {
								size: formatBytes(totalSize(pending)),
							})}
							checked={moveExisting}
							onCheckedChange={(checked) => setMoveExisting(checked === true)}
							disabled={busy}
						/>
					) : null}
				</View>

				<Button
					testID='save-download-location'
					backgroundColor='primary'
					borderColor='primary'
					disabled={busy || changesNothing}
					pending={busy}
					onPress={() => {
						void save()
					}}>
					<JText fontWeight='6' color='background'>
						{t('common.save')}
					</JText>
				</Button>
			</View>
		</SheetContent>
	)
}
