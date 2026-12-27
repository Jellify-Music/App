import React, { useEffect, useRef, useState } from 'react'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useEqualizer, useEqualizerPresets, type EqualizerBand } from 'nitro-ui-player'
import { View } from 'unistyles'
import { Presets } from 'app-hapticpresets'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import Icon from '../Global/components/icon'
import Slider from '../Global/components/slider'
import JText from '../Global/components/text'
import { SwitchWithLabel } from '../Global/utils/switch-with-label'
import ActionChip from '../Settings/components/sections/action-chip'
import { useIsCasting } from '../../stores/player/engine'
import { useTheme } from '../../theme/ThemeProvider'
import { sizableTextMetrics } from '../../theme/tokens'
import { themed } from '../../theme/styles'
import {
	dbToSliderValue,
	formatCompactFrequency,
	formatGainLabel,
	sliderValueToDb,
} from '../../utils/audio/equalizer'
import { captureWarning, LoggingContext } from '../../utils/logging'
import { applyHapticFeedback } from '../../utils/haptics'
import { usePressable } from '../../theme/pressable'
import {
	EQ_GAIN_STEP,
	EQ_SLIDER_MAX,
	EQ_NOTCH_INTERVAL,
} from '../../configs/player/equalizer.config'

const ROW = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } as const

export default function EqualizerScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const isCasting = useIsCasting()

	const { isEnabled, bands, setEnabled, setBandGain, reset, isLoading } = useEqualizer()

	const { builtInPresets, applyPreset, currentPreset } = useEqualizerPresets()

	// The preset list is long, so it stays collapsed behind the current preset until opened
	const [presetsExpanded, setPresetsExpanded] = useState<boolean>(false)

	const presetsPress = usePressable({
		onPress: () => setPresetsExpanded((expanded) => !expanded),
		opacity: 0.7,
	})

	/**
	 * The equalizer state restores natively while {@link useEqualizer} is
	 * loading, so gate the controls until then to keep an early gain commit
	 * from being clobbered by the initial state load.
	 */
	const sectionsDisabled = !isEnabled || isLoading

	const handleEnabledChange = (enabled: boolean) => {
		setEnabled(enabled).catch((error) => {
			captureWarning(LoggingContext.Equalizer, 'Failed to toggle equalizer', error)
		})
	}

	const handleGainChange = (bandIndex: number, gainDb: number) => {
		setBandGain(bandIndex, gainDb).catch((error) => {
			captureWarning(
				LoggingContext.Equalizer,
				`Failed to set gain for band ${bandIndex}`,
				error,
			)
		})
	}

	const handleApplyPreset = (name: string) => {
		applyHapticFeedback('info')
		applyPreset(name).catch((error) => {
			captureWarning(LoggingContext.Equalizer, `Failed to apply preset ${name}`, error)
		})
	}

	const handleReset = () => {
		applyHapticFeedback('info')
		reset().catch((error) => {
			captureWarning(LoggingContext.Equalizer, 'Failed to reset equalizer', error)
		})
	}

	return (
		<View style={themed.screen} testID='settings-screen-equalizer'>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: Math.max(bottom, 16) + 16 }}>
					<View layout={{ gap: 18, margin: 18 }}>
						<View layout={ROW}>
							<View layout={{ flex: 1 }}>
								<JText fontSize='4' {...sizableTextMetrics('4')} fontWeight='6'>
									{t('settings.equalizer.enable')}
								</JText>
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'>
									{t('settings.equalizer.enableDescription')}
								</JText>
							</View>
							<SwitchWithLabel
								testID='equalizer-enabled-switch'
								checked={isEnabled}
								onCheckedChange={handleEnabledChange}
								size='2'
							/>
						</View>

						{isCasting && (
							<View
								layout={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}
								testID='equalizer-cast-hint'>
								<Icon name='cast' color='warning' size='2' />
								<JText
									fontSize='2'
									{...sizableTextMetrics('2')}
									color='borderColor'
									layout={{ flex: 1 }}>
									{t('settings.equalizer.castHint')}
								</JText>
							</View>
						)}

						<View
							layout={{ gap: 18 }}
							style={{ opacity: sectionsDisabled ? 0.5 : 1 }}
							isUserInteractionEnabled={!sectionsDisabled}
							testID='equalizer-sections'>
							<View layout={{ gap: 13 }}>
								<View
									layout={{
										...ROW,
										margin: -PRESETS_HIT_SLOP,
										padding: PRESETS_HIT_SLOP,
									}}
									gestureRecognizers={presetsPress}
									accessible
									accessibilityRole='button'
									testID='equalizer-presets-toggle'>
									<View layout={{ flex: 1, gap: 2 }}>
										<JText
											fontSize='4'
											{...sizableTextMetrics('4')}
											fontWeight='6'>
											{t('settings.equalizer.presets')}
										</JText>
										<JText
											fontSize='2'
											{...sizableTextMetrics('2')}
											color='borderColor'>
											{t('settings.equalizer.currentPreset', {
												preset:
													currentPreset ?? t('settings.equalizer.custom'),
											})}
										</JText>
									</View>

									<Icon
										name={presetsExpanded ? 'chevron-up' : 'chevron-down'}
										color='borderColor'
										size='7'
									/>
								</View>

								{presetsExpanded && (
									<View
										layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}
										testID='equalizer-preset-list'>
										{builtInPresets.map((preset) => (
											<ActionChip
												key={preset.name}
												testID={`equalizer-preset-${preset.name}`}
												label={preset.name}
												active={preset.name === currentPreset}
												onPress={() => handleApplyPreset(preset.name)}
												icon='check'
											/>
										))}
									</View>
								)}
							</View>

							<View layout={{ gap: 13 }}>
								<View layout={ROW}>
									<JText fontSize='4' {...sizableTextMetrics('4')} fontWeight='6'>
										{t('settings.equalizer.bands')}
									</JText>

									<Icon
										name='backup-restore'
										color='warning'
										size='6'
										onPress={handleReset}
										accessibilityLabel={t('settings.equalizer.reset')}
										testID='equalizer-reset-button'
									/>
								</View>

								<View
									layout={{
										flexDirection: 'row',
										justifyContent: 'space-between',
									}}
									testID='equalizer-bands'>
									{bands.map((band) => (
										<EqualizerBandColumn
											key={band.index}
											band={band}
											onGainChange={handleGainChange}
										/>
									))}
								</View>
							</View>
						</View>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}

interface EqualizerBandColumnProps {
	band: EqualizerBand
	onGainChange: (bandIndex: number, gainDb: number) => void
}

function EqualizerBandColumn({ band, onGainChange }: EqualizerBandColumnProps): React.JSX.Element {
	const { primary, neutral } = useTheme()

	const gestureActive = useRef<boolean>(false)

	const [sliderValue, setSliderValue] = useState<number>(dbToSliderValue(band.gainDb))

	const [displayGainDb, setDisplayGainDb] = useState<number>(band.gainDb)

	// The gain the drag last stepped to, so each new step gets one haptic
	const lastStepGainDb = useRef<number>(band.gainDb)

	/**
	 * Sync the slider when the band changes externally (presets, reset, native
	 * events) with its exact gain, which may sit between the slider's steps.
	 * The slider itself ignores value changes mid-gesture.
	 */
	useEffect(() => {
		if (!gestureActive.current) {
			setSliderValue(dbToSliderValue(band.gainDb))
			setDisplayGainDb(band.gainDb)
			lastStepGainDb.current = band.gainDb
		}
	}, [band.gainDb])

	const handleValueUpdate = (value: number) => {
		const gainDb = sliderValueToDb(value)

		if (gainDb !== lastStepGainDb.current) Presets.wisp()

		lastStepGainDb.current = gainDb
		setDisplayGainDb(gainDb)
	}

	const handleValueChange = (value: number) => {
		applyHapticFeedback('info')

		const gainDb = sliderValueToDb(value)

		setSliderValue(dbToSliderValue(gainDb))
		setDisplayGainDb(gainDb)
		lastStepGainDb.current = gainDb

		onGainChange(band.index, gainDb)
	}

	return (
		<View
			layout={{ flex: 1, alignItems: 'center', gap: 7 }}
			testID={`equalizer-band-column-${band.index}`}>
			<JText
				fontSize='1'
				{...sizableTextMetrics('1')}
				fontWeight='6'
				fontVariant={['tabular-nums']}
				color='borderColor'
				textAlign='center'
				testID={`equalizer-band-gain-${band.index}`}>
				{formatGainLabel(displayGainDb)}
			</JText>

			<View layout={{ height: EQ_SLIDER_HEIGHT, alignSelf: 'stretch', alignItems: 'center' }}>
				<SliderNotches />

				<Slider
					testID={`equalizer-band-slider-${band.index}`}
					vertical
					value={sliderValue}
					onValueUpdate={handleValueUpdate}
					onValueChange={handleValueChange}
					maxValue={EQ_SLIDER_MAX}
					step={EQ_GAIN_STEP}
					stepResistance={0.7}
					thumbWidth={EQ_THUMB_WIDTH}
					color={primary}
					backgroundColor={neutral}
					thumbShadowColor='black'
					trackHeight={EQ_TRACK_HEIGHT}
					gestureActiveRef={gestureActive}
					hitSlop={8}
				/>
			</View>

			<JText
				fontSize='1'
				{...sizableTextMetrics('1')}
				color='borderColor'
				textAlign='center'
				accessibilityLabel={band.frequencyLabel}>
				{formatCompactFrequency(band.centerFrequency)}
			</JText>
		</View>
	)
}

const PRESETS_HIT_SLOP = 8

const EQ_SLIDER_HEIGHT = 200

const EQ_TRACK_HEIGHT = 5

const EQ_THUMB_WIDTH = 8

const EQ_NOTCH_THICKNESS = 1

const EQ_NOTCH_COUNT = EQ_SLIDER_MAX / EQ_NOTCH_INTERVAL + 1

/**
 * Draws notches behind a band slider at every {@link EQ_NOTCH_INTERVAL}.
 *
 * The slider travels its thumb's center from half a thumb in from either end,
 * so the notches are inset to match and spaced evenly between those points,
 * with the top notch at the maximum gain.
 */
function SliderNotches(): React.JSX.Element {
	return (
		<View
			isUserInteractionEnabled={false}
			layout={{
				position: 'absolute',
				top: 0,
				bottom: 0,
				left: 0,
				right: 0,
				alignItems: 'center',
				justifyContent: 'space-between',
				paddingVertical: (EQ_THUMB_WIDTH - EQ_NOTCH_THICKNESS) / 2,
			}}>
			{Array.from({ length: EQ_NOTCH_COUNT }, (_, index) => (
				<View
					key={index}
					layout={{ height: EQ_NOTCH_THICKNESS, width: EQ_TRACK_HEIGHT * 2 }}
					style={themed.background('borderColor')}
				/>
			))}
		</View>
	)
}
