import { Platform } from 'nitro-ui-core'
import {
	AudioDevices,
	AudioRoutePicker,
	Cast,
	useAudioDevices,
	useAudioOutputs,
	useCastDevices,
	useCastState,
} from 'nitro-ui-player'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { IS_FOSS_BUILD } from '../../configs/config'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { useIsCasting } from '../../stores/player/engine'
import { usePressable } from '../../theme/pressable'
import { sizableTextMetrics } from '../../theme/tokens'
import { handleError } from '../../utils/errors'
import { applyHapticFeedback } from '../../utils/haptics'
import { LoggingContext } from '../../utils/logging'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import SheetContent, { useNativeSheetBottomInset } from '../Global/components/sheet-content'
import JText from '../Global/components/text'
import { describeAndroidDevice, describeIosOutput } from './outputs'

/**
 * Sheet for choosing where music plays: this device and what's connected to it, AirPlay on iOS, and
 * Google Cast devices. A native sheet on the root stack, opened via `openAudioOutputSheet`.
 */
export default function AudioOutputSheet(): React.JSX.Element {
	const bottom = useNativeSheetBottomInset()

	return (
		<SheetContent>
			<View layout={{ paddingBottom: bottom + 8 }}>
				{Platform.OS === 'ios' ? <IosOutputs /> : <AndroidOutputs />}
				{!IS_FOSS_BUILD && <CastOutputs />}
			</View>
		</SheetContent>
	)
}

/** iOS keeps its list of outputs to itself, so this shows the current one and opens the system's picker. */
function IosOutputs(): React.JSX.Element {
	const { t } = useTranslation()
	const { outputs } = useAudioOutputs()
	const isCasting = useIsCasting()

	const output = outputs[0]
	const { icon, isBuiltIn } = describeIosOutput(output?.type ?? 'built_in_speaker')

	return (
		<View>
			<SectionTitle>{t('audioOutput.title')}</SectionTitle>
			<OutputRow
				icon={icon}
				name={isBuiltIn || !output ? t('audioOutput.thisDevice') : output.name}
				isActive={!isCasting}
				onPress={isCasting ? stopCasting : undefined}
			/>
			<OutputRow
				icon='cast-audio-variant'
				name={t('audioOutput.airPlayAndBluetooth')}
				onPress={() => AudioRoutePicker?.showRoutePicker()}
			/>
		</View>
	)
}

function AndroidOutputs(): React.JSX.Element {
	const { t } = useTranslation()
	const { devices, refresh } = useAudioDevices()
	const isCasting = useIsCasting()

	const select = async (id: number) => {
		applyHapticFeedback('info')
		try {
			await AudioDevices?.setAudioDevice(id)
			if (isCasting) await Cast.endCastSession()
		} catch (error) {
			handleError(error, LoggingContext.NitroPlayer, 'switchOutput')
		}
		refresh()
	}

	return (
		<View>
			<SectionTitle>{t('audioOutput.title')}</SectionTitle>
			{devices.map((device) => {
				const { icon, isBuiltIn } = describeAndroidDevice(device)
				return (
					<OutputRow
						key={device.id}
						icon={icon}
						name={isBuiltIn ? t('audioOutput.thisDevice') : device.name}
						isActive={device.isActive && !isCasting}
						onPress={() => select(device.id)}
					/>
				)
			})}
		</View>
	)
}

function CastOutputs(): React.JSX.Element {
	const { t } = useTranslation()
	const devices = useCastDevices()
	const { state } = useCastState()

	const isCasting = state === 'connected'

	return (
		<View>
			<SectionTitle>{t('audioOutput.googleCast')}</SectionTitle>
			{devices.length === 0 && (
				<View layout={ROW_LAYOUT}>
					<JText fontSize='4' color='neutral' {...sizableTextMetrics('4')}>
						{t('audioOutput.searching')}
					</JText>
				</View>
			)}
			{devices.map((device) => (
				<OutputRow
					key={device.id}
					icon='cast-audio'
					name={device.name}
					detail={device.isActive && !isCasting ? t('audioOutput.connecting') : undefined}
					isActive={device.isActive && isCasting}
					onPress={
						device.isActive
							? undefined
							: () => {
									applyHapticFeedback('info')
									Cast.connectToCastDevice(device.id)
								}
					}
				/>
			))}
			{isCasting && (
				<OutputRow
					icon='close-circle-outline'
					name={t('audioOutput.stopCasting')}
					onPress={stopCasting}
				/>
			)}
		</View>
	)
}

function stopCasting() {
	applyHapticFeedback('info')
	Cast.endCastSession().catch((error) => handleError(error, LoggingContext.Cast, 'stopCasting'))
}

const ROW_LAYOUT = {
	flexDirection: 'row',
	alignItems: 'center',
	minHeight: 48,
	paddingHorizontal: 16,
	gap: 13,
} as const

function SectionTitle({ children }: { children: string }): React.JSX.Element {
	return (
		<View layout={{ ...ROW_LAYOUT, minHeight: 36 }}>
			<JText fontSize='4' fontWeight='6' {...sizableTextMetrics('4')}>
				{children}
			</JText>
		</View>
	)
}

function OutputRow({
	icon,
	name,
	detail,
	isActive = false,
	onPress,
}: {
	icon: MaterialDesignIconsIconName
	name: string
	detail?: string | undefined
	isActive?: boolean
	onPress?: (() => void) | undefined
}): React.JSX.Element {
	const pressable = usePressable({
		onPress,
		opacity: onPress ? ICON_PRESS_STYLES.press : undefined,
	})
	const color = isActive ? 'primary' : 'color'

	return (
		<View layout={ROW_LAYOUT} accessibilityLabel={name} gestureRecognizers={pressable}>
			<Icon size='7' name={icon} color={color} />
			<View layout={{ flex: 1 }}>
				<JText
					fontSize='4'
					fontWeight={isActive ? '6' : undefined}
					color={color}
					numberOfLines={1}
					{...sizableTextMetrics('4')}>
					{name}
				</JText>
				{detail && (
					<JText fontSize='2' color='neutral' {...sizableTextMetrics('2')}>
						{detail}
					</JText>
				)}
			</View>
			{isActive && <Icon size='7' name='check' color='primary' />}
		</View>
	)
}
