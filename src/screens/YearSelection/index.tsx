import React, { useState } from 'react'
import { useNavigation } from '@react-navigation/core'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { Modal } from 'app-modal'
import { useTranslation } from 'react-i18next'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Spinner from '../../components/Global/components/spinner'
import { usePressable, useScrollViewKeyboardTaps } from '../../theme/pressable'
import { KeyboardTapsContext } from '../../theme/keyboard-taps'
import { bodyLineHeights, sizableTextMetrics } from '../../theme/tokens'
import useLibraryStore from '../../stores/library'
import { useLibraryYears } from '../../api/queries/years'
import type LibraryStackParamList from '../Library/types'
import type { YearSelectionProps } from '../Library/types'
import type { NativeStackNavigationProp } from '../types'
import { applyHapticFeedback } from '../../utils/haptics'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

const ANY = 'any'
type Picking = 'min' | 'max' | null

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const
const PICKER_MAX_HEIGHT = 330
const BUTTON_LAYOUT = { paddingHorizontal: 16 } as const

type PressableViewProps = {
	onPress: () => void
	pressedOpacity?: number
	children: React.ReactNode
}

function PressableView({ onPress, pressedOpacity, children }: PressableViewProps) {
	const press = usePressable({ onPress, opacity: pressedOpacity })
	return <View gestureRecognizers={press}>{children}</View>
}

type PickerRowProps = { label: string; selected: boolean; onPress: () => void }

function PickerRow({ label, selected, onPress }: PickerRowProps) {
	const press = usePressable({ onPress, opacity: 0.6 })
	return (
		<View gestureRecognizers={press}>
			<View
				layout={{ padding: 13, flexDirection: 'row', alignItems: 'center' }}
				style={[selected && themed.background('background75'), { cornerRadius: 5 }]}>
				<JText
					fontSize='4'
					{...sizableTextMetrics('4')}
					fontWeight={selected ? 600 : undefined}>
					{label}
				</JText>
			</View>
		</View>
	)
}

function YearField({ value, onPress }: { value: string; onPress: () => void }) {
	return (
		<PressableView onPress={onPress}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					padding: 13,
				}}
				style={[
					{ borderWidth: 1 },
					themed.background('background75'),
					themed.border('borderColor'),
					{ cornerRadius: 5 },
				]}>
				<JText fontSize='4' {...sizableTextMetrics('4')}>
					{value}
				</JText>
				<Icon name='chevron-down' color='borderColor' />
			</View>
		</PressableView>
	)
}

type PickerSheetProps = {
	title: string
	options: number[]
	currentValue: number | typeof ANY
	anyLabel: string
	onSelect: (year: number | typeof ANY) => void
	onClose: () => void
}

function PickerSheet({
	title,
	options,
	currentValue,
	anyLabel,
	onSelect,
	onClose,
}: PickerSheetProps) {
	const dismiss = usePressable({ onPress: onClose })
	const keyboardTaps = useScrollViewKeyboardTaps('handled')

	return (
		<View layout={{ flex: 1, justifyContent: 'flex-end' }}>
			<View layout={FILL} style={{ background: 0x00000080 }} gestureRecognizers={dismiss} />
			<View layout={{ justifyContent: 'flex-end' }}>
				<View
					layout={{ padding: 18, maxHeight: '100%' }}
					style={[
						themed.background('background'),
						{
							cornerRadius: 9,
							maskedCorners: ['topLeft', 'topRight'],
						},
					]}>
					<JText
						fontSize='5'
						{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
						fontWeight='6'
						layout={{ marginBottom: 13 }}>
						{title}
					</JText>
					<ScrollView
						layout={{ flex: 0, maxHeight: PICKER_MAX_HEIGHT }}
						showsVerticalScrollIndicator
						gestureRecognizers={keyboardTaps.gestureRecognizers}>
						<KeyboardTapsContext value={keyboardTaps.keyboardShouldPersistTaps}>
							<ScrollViewContent>
								<PickerRow
									label={anyLabel}
									selected={currentValue === ANY}
									onPress={() => onSelect(ANY)}
								/>
								{options.map((y) => (
									<PickerRow
										key={y}
										label={String(y)}
										selected={currentValue === y}
										onPress={() => onSelect(y)}
									/>
								))}
							</ScrollViewContent>
						</KeyboardTapsContext>
					</ScrollView>
				</View>
			</View>
		</View>
	)
}

const readLibraryFilters = () => useLibraryStore.getState().filters

export default function YearSelectionScreen({ route }: YearSelectionProps): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const tab = route.params?.tab ?? 'Tracks'
	const { years: availableYears, isPending, isError } = useLibraryYears()
	const storeFilters = readLibraryFilters()[tab === 'Albums' ? 'albums' : 'tracks']
	const [minYear, setMinYear] = useState<number | typeof ANY>(storeFilters.yearMin ?? ANY)
	const [maxYear, setMaxYear] = useState<number | typeof ANY>(storeFilters.yearMax ?? ANY)
	const [picking, setPicking] = useState<Picking>(null)

	const minYearOptions = (() => {
		if (availableYears.length === 0) return []
		const max = typeof maxYear === 'number' ? maxYear : Math.max(...availableYears)
		return availableYears.filter((y) => y <= max)
	})()

	const maxYearOptions = (() => {
		if (availableYears.length === 0) return []
		const min = typeof minYear === 'number' ? minYear : Math.min(...availableYears)
		return availableYears.filter((y) => y >= min)
	})()

	const handleOpenMin = () => {
		applyHapticFeedback('info')
		setPicking('min')
	}

	const handleOpenMax = () => {
		applyHapticFeedback('info')
		setPicking('max')
	}

	const handleSelectMin = (year: number | typeof ANY) => {
		applyHapticFeedback('info')
		setMinYear(year)
		setPicking(null)
		if (year !== ANY && typeof maxYear === 'number' && year > maxYear) {
			setMaxYear(year)
		}
	}

	const handleSelectMax = (year: number | typeof ANY) => {
		applyHapticFeedback('info')
		setMaxYear(year)
		setPicking(null)
		if (year !== ANY && typeof minYear === 'number' && year < minYear) {
			setMinYear(year)
		}
	}

	const handleSave = () => {
		applyHapticFeedback('info')
		const payload = {
			yearMin: minYear === ANY ? undefined : minYear,
			yearMax: maxYear === ANY ? undefined : maxYear,
		}
		if (tab === 'Albums') {
			useLibraryStore.getState().setAlbumsFilters(payload)
		} else {
			useLibraryStore.getState().setTracksFilters(payload)
		}
		libraryStackNavigation.goBack()
	}

	const handleClear = () => {
		applyHapticFeedback('info')
		setMinYear(ANY)
		setMaxYear(ANY)
		const payload = { yearMin: undefined, yearMax: undefined }
		if (tab === 'Albums') {
			useLibraryStore.getState().setAlbumsFilters(payload)
		} else {
			useLibraryStore.getState().setTracksFilters(payload)
		}
	}

	const hasSelection = minYear !== ANY || maxYear !== ANY
	const rangeLabel = hasSelection
		? `${minYear === ANY ? '…' : minYear} – ${maxYear === ANY ? '…' : maxYear}`
		: null

	const minLabel = minYear === ANY ? t('common.any') : String(minYear)
	const maxLabel = maxYear === ANY ? t('common.any') : String(maxYear)

	if (isPending && availableYears.length === 0) {
		return (
			<View layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
				<Spinner size='large' />
			</View>
		)
	}

	if (isError) {
		return (
			<View
				layout={{
					flex: 1,
					alignItems: 'center',
					justifyContent: 'center',
					padding: 18,
				}}>
				<JText fontSize='4' {...sizableTextMetrics('4')} color='borderColor'>
					{t('years.loadError')}
				</JText>
				<View layout={{ marginTop: 18 }}>
					<Button
						size='md'
						layout={BUTTON_LAYOUT}
						onPress={libraryStackNavigation.goBack}>
						{t('common.goBack')}
					</Button>
				</View>
			</View>
		)
	}

	const pickerOptions = picking === 'min' ? minYearOptions : maxYearOptions
	const onSelectOption = picking === 'min' ? handleSelectMin : handleSelectMax
	const currentValue = picking === 'min' ? minYear : maxYear

	return (
		<View style={themed.screen}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
					padding: 18,
				}}>
				<Button
					variant='outlined'
					size='md'
					layout={BUTTON_LAYOUT}
					onPress={libraryStackNavigation.goBack}>
					{t('common.cancel')}
				</Button>
				<JText
					fontSize='6'
					{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}
					fontWeight='8'>
					{t('filters.yearRange')}
				</JText>
				<Button
					variant='outlined'
					size='md'
					layout={BUTTON_LAYOUT}
					onPress={handleClear}
					disabled={!hasSelection}>
					{t('common.clear')}
				</Button>
			</View>
			<View style={themed.hairline} />

			<View layout={{ flex: 1, padding: 18, gap: 7 }}>
				<JText
					fontSize='5'
					{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
					fontWeight='6'
					layout={{ marginBottom: 7 }}>
					{t('years.min')}
				</JText>
				<YearField value={minLabel} onPress={handleOpenMin} />

				<JText
					fontSize='5'
					{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
					fontWeight='6'
					layout={{ marginBottom: 7, marginTop: 13 }}>
					{t('years.max')}
				</JText>
				<YearField value={maxLabel} onPress={handleOpenMax} />
			</View>

			{hasSelection && (
				<>
					<View style={themed.hairline} />
					<View
						layout={{
							flexDirection: 'row',
							justifyContent: 'space-evenly',
							alignItems: 'center',
							padding: 18,
						}}>
						<JText
							fontSize='3'
							{...sizableTextMetrics('3', undefined, bodyLineHeights['3'])}
							fontWeight='8'
							color='primary'>
							{rangeLabel ?? ''}
						</JText>
						<Button
							variant='outlined'
							size='md'
							layout={BUTTON_LAYOUT}
							borderColor='primary'
							onPress={handleSave}>
							<JText fontSize='4' color='primary' fontWeight='6'>
								{t('common.apply')}
							</JText>
						</Button>
					</View>
				</>
			)}

			<Modal
				visible={picking !== null}
				transparent
				animationType='fade'
				onRequestClose={() => setPicking(null)}>
				<PickerSheet
					title={picking === 'min' ? t('years.selectMin') : t('years.selectMax')}
					options={pickerOptions}
					currentValue={currentValue}
					anyLabel={t('common.any')}
					onSelect={onSelectOption}
					onClose={() => setPicking(null)}
				/>
			</Modal>
		</View>
	)
}
