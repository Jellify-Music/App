import React, { useEffect, useState } from 'react'
import { useNavigation } from '@react-navigation/core'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import Spinner from '../../components/Global/components/spinner'
import { useAnimatedValue, useBoundRef, applyOpacity } from '../../components/Global/utils/Animated'
import { usePressable } from '../../theme/pressable'
import { bodyLineHeights, radiusTokens, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import useLibraryStore from '../../stores/library'
import { useLibraryYears } from '../../api/queries/years'
import type LibraryStackParamList from '../Library/types'
import type { YearSelectionProps } from '../Library/types'
import type { NativeStackNavigationProp } from '../types'
import { applyHapticFeedback } from '../../utils/haptics'

const ANY = 'any'
type Picking = 'min' | 'max' | null

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const
const FADE_MS = 300
const PICKER_MAX_HEIGHT = 330
const BUTTON_LAYOUT = { paddingHorizontal: spaceTokens['3-5'] } as const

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
				className={selected ? 'bg-background75' : undefined}
				layout={{ padding: spaceTokens['3'], flexDirection: 'row', alignItems: 'center' }}
				style={{ cornerRadius: radiusTokens['2'] }}>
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
				className='bg-background75 border border-borderColor'
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					padding: spaceTokens['3'],
				}}
				style={{ cornerRadius: radiusTokens['2'] }}>
				<JText fontSize='4' {...sizableTextMetrics('4')}>
					{value}
				</JText>
				<Icon name='chevron-down' color='borderColor' />
			</View>
		</PressableView>
	)
}

type PickerOverlayProps = {
	title: string
	options: number[]
	currentValue: number | typeof ANY
	anyLabel: string
	onSelect: (year: number | typeof ANY) => void
	onClose: () => void
}

// Switches to Modules/Modal once it lands: #294
function PickerOverlay({
	title,
	options,
	currentValue,
	anyLabel,
	onSelect,
	onClose,
}: PickerOverlayProps) {
	const opacity = useAnimatedValue(0)
	const ref = useBoundRef(opacity, applyOpacity)
	const dismiss = usePressable({ onPress: onClose })

	useEffect(() => {
		opacity.timing(1, { duration: FADE_MS })
	}, [opacity])

	return (
		<View ref={ref} layout={{ ...FILL, justifyContent: 'flex-end' }}>
			<View layout={FILL} style={{ background: 0x00000080 }} gestureRecognizers={dismiss} />
			<View layout={{ justifyContent: 'flex-end' }}>
				<View
					className='bg-background'
					layout={{ padding: spaceTokens['4'], maxHeight: '100%' }}
					style={{
						cornerRadius: radiusTokens['4'],
						maskedCorners: ['topLeft', 'topRight'],
					}}>
					<JText
						fontSize='5'
						{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
						fontWeight='6'
						layout={{ marginBottom: spaceTokens['3'] }}>
						{title}
					</JText>
					<ScrollView
						layout={{ flex: 0, maxHeight: PICKER_MAX_HEIGHT }}
						showsVerticalScrollIndicator>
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
					</ScrollView>
				</View>
			</View>
		</View>
	)
}

export default function YearSelectionScreen({ route }: YearSelectionProps): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const tab = route.params?.tab ?? 'Tracks'
	const { years: availableYears, isPending, isError } = useLibraryYears()
	const storeFilters = useLibraryStore.getState().filters[tab === 'Albums' ? 'albums' : 'tracks']
	const [minYear, setMinYear] = useState<number | typeof ANY>(storeFilters.yearMin ?? ANY)
	const [maxYear, setMaxYear] = useState<number | typeof ANY>(storeFilters.yearMax ?? ANY)
	const [picking, setPicking] = useState<Picking>(null)

	useEffect(() => {
		if (picking === null) return
		libraryStackNavigation.setOptions({ onAndroidBackPress: () => setPicking(null) })
		return () => libraryStackNavigation.setOptions({ onAndroidBackPress: undefined })
	}, [picking, libraryStackNavigation])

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
					padding: spaceTokens['4'],
				}}>
				<JText fontSize='4' {...sizableTextMetrics('4')} color='borderColor'>
					{t('years.loadError')}
				</JText>
				<View layout={{ marginTop: spaceTokens['4'] }}>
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
		<View className='bg-background' layout={{ flex: 1 }}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
					padding: spaceTokens['4'],
				}}>
				<Button size='md' layout={BUTTON_LAYOUT} onPress={libraryStackNavigation.goBack}>
					{t('common.cancel')}
				</Button>
				<JText
					fontSize='6'
					{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}
					fontWeight='8'>
					{t('filters.yearRange')}
				</JText>
				<Button
					size='md'
					layout={BUTTON_LAYOUT}
					onPress={handleClear}
					disabled={!hasSelection}>
					{t('common.clear')}
				</Button>
			</View>
			<View className='bg-borderColor' layout={{ height: 1 }} />

			<View layout={{ flex: 1, padding: spaceTokens['4'], gap: spaceTokens['2'] }}>
				<JText
					fontSize='5'
					{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
					fontWeight='6'
					layout={{ marginBottom: spaceTokens['2'] }}>
					{t('years.min')}
				</JText>
				<YearField value={minLabel} onPress={handleOpenMin} />

				<JText
					fontSize='5'
					{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}
					fontWeight='6'
					layout={{ marginBottom: spaceTokens['2'], marginTop: spaceTokens['3'] }}>
					{t('years.max')}
				</JText>
				<YearField value={maxLabel} onPress={handleOpenMax} />
			</View>

			{hasSelection && (
				<>
					<View className='bg-borderColor' layout={{ height: 1 }} />
					<View
						layout={{
							flexDirection: 'row',
							justifyContent: 'space-evenly',
							alignItems: 'center',
							padding: spaceTokens['4'],
						}}>
						<JText
							fontSize='3'
							{...sizableTextMetrics('3', undefined, bodyLineHeights['3'])}
							fontWeight='8'
							color='primary'>
							{rangeLabel ?? ''}
						</JText>
						<Button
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

			{picking !== null && (
				<PickerOverlay
					title={picking === 'min' ? t('years.selectMin') : t('years.selectMax')}
					options={pickerOptions}
					currentValue={currentValue}
					anyLabel={t('common.any')}
					onSelect={onSelectOption}
					onClose={() => setPicking(null)}
				/>
			)}
		</View>
	)
}
