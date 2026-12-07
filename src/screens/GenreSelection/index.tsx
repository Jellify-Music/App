import React, { useState } from 'react'
import { useNavigation } from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import { Text, View } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useTranslation } from 'react-i18next'
import { useGenres } from '../../api/queries/genre'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import ItemImage from '../../components/Global/components/image'
import RecycledList from '../../components/Global/components/Lists/recycled-list'
import Spinner from '../../components/Global/components/spinner'
import JText from '../../components/Global/components/text'
import { backgroundColorClass, textColorClass } from '../../theme/classes'
import { usePressable } from '../../theme/pressable'
import {
	bodyLineHeights,
	fontSizeTokens,
	sizableTextLineBox,
	sizableTextMetrics,
	spaceTokens,
	textMeasurementRounding,
} from '../../theme/tokens'
import useLibraryStore from '../../stores/library'
import { getItemName } from '../../utils/formatting/item-names'
import { applyHapticFeedback } from '../../utils/haptics'
import type LibraryStackParamList from '../Library/types'
import type { NativeStackNavigationProp } from '../types'

const BORDER_LAYOUT = { height: 1 } as const

const readLibraryFilters = () => useLibraryStore.getState().filters

const buttonLayout = (lineBox: number) =>
	({
		height:
			(Platform.OS === 'ios' ? textMeasurementRounding(lineBox) : lineBox) +
			2 * spaceTokens['2'] +
			2,
		paddingHorizontal: spaceTokens['3'],
	}) as const

const HEADER_BUTTON_LAYOUT = buttonLayout(bodyLineHeights['3'])

const APPLY_BUTTON_LAYOUT = buttonLayout(sizableTextLineBox)

const BUTTON_LABEL_LAYOUT = {
	paddingBottom:
		Platform.OS === 'ios'
			? textMeasurementRounding(bodyLineHeights['3']) - bodyLineHeights['3']
			: 0,
} as const

function ButtonLabel({ children }: { children: string }) {
	return (
		<Text
			className={textColorClass.color}
			fontSize={fontSizeTokens['3']}
			fontWeight='semibold'
			lineHeight={bodyLineHeights['3']}
			layout={BUTTON_LABEL_LAYOUT}>
			{children}
		</Text>
	)
}

type GenreRowProps = {
	genre: BaseItemDto
	selected: boolean
	onToggle: (genreId: string) => void
}

function GenreRow({ genre, selected, onToggle }: GenreRowProps) {
	const press = usePressable({ onPress: () => onToggle(genre.Id!), opacity: 0.6 })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				padding: spaceTokens['3'],
				gap: spaceTokens['3'],
			}}
			gestureRecognizers={press}>
			<ItemImage item={genre} width='11' height='3' />
			<View layout={{ flex: 1 }}>
				<JText fontWeight='6' {...sizableTextMetrics('3')}>
					{getItemName(genre)}
				</JText>
				{genre.SongCount !== undefined && (
					<JText color='borderColor' {...sizableTextMetrics('3')}>
						{`${genre.SongCount} tracks`}
					</JText>
				)}
			</View>
			<Icon
				name={selected ? 'check-circle-outline' : 'circle-outline'}
				color={selected ? 'primary' : 'borderColor'}
			/>
		</View>
	)
}

type SelectAllRowProps = {
	count: number | undefined
	allSelected: boolean
	onPress: () => void
}

function SelectAllRow({ count, allSelected, onPress }: SelectAllRowProps) {
	const { t } = useTranslation()
	const press = usePressable({ onPress, opacity: 0.6 })

	return (
		<View
			className='bg-background75'
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				padding: spaceTokens['3'],
				gap: spaceTokens['3'],
			}}
			gestureRecognizers={press}>
			<View layout={{ flex: 1 }}>
				<JText fontWeight='6' {...sizableTextMetrics('3')}>
					{t('genres.selectAll')}
				</JText>
				{count !== undefined && (
					<JText color='borderColor' {...sizableTextMetrics('3')}>
						{`${count} genres`}
					</JText>
				)}
			</View>
			<Icon
				name={allSelected ? 'check-circle-outline' : 'circle-outline'}
				color={allSelected ? 'primary' : 'borderColor'}
			/>
		</View>
	)
}

function LetterHeader({ letter }: { letter: string }) {
	return (
		<View
			className='bg-background75'
			layout={{ paddingVertical: spaceTokens['2'], paddingHorizontal: spaceTokens['4'] }}>
			<JText
				fontSize='5'
				fontWeight='6'
				{...sizableTextMetrics('5', undefined, bodyLineHeights['5'])}>
				{letter}
			</JText>
		</View>
	)
}

export default function GenreSelectionScreen(): React.JSX.Element {
	const { t } = useTranslation()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const { data: genres, hasNextPage, fetchNextPage, isPending, isFetchingNextPage } = useGenres()
	const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
		readLibraryFilters().tracks.genreIds ?? [],
	)

	const genresByLetter = (() => {
		if (!genres) return new Map<string, BaseItemDto[]>()
		const grouped = new Map<string, BaseItemDto[]>()
		genres.forEach((genre) => {
			const name = genre.Name ?? genre.SortName ?? ''
			const firstLetter = name.charAt(0).toUpperCase()
			const letter = /[A-Z]/.test(firstLetter) ? firstLetter : '#'
			if (!grouped.has(letter)) {
				grouped.set(letter, [])
			}
			grouped.get(letter)!.push(genre)
		})
		return grouped
	})()

	const flattenedGenres = (() => {
		const result: (BaseItemDto | string)[] = []
		const sortedLetters = Array.from(genresByLetter.keys()).sort((a, b) => {
			if (a === '#') return -1
			if (b === '#') return 1
			return a.localeCompare(b)
		})
		sortedLetters.forEach((letter) => {
			result.push(letter)
			const letterGenres = genresByLetter.get(letter)!
			letterGenres.sort((a, b) => {
				const aName = a.Name ?? a.SortName ?? ''
				const bName = b.Name ?? b.SortName ?? ''
				return aName.localeCompare(bName)
			})
			result.push(...letterGenres)
		})
		return result
	})()

	const toggleGenre = (genreId: string) => {
		applyHapticFeedback('info')
		setSelectedGenreIds((prev) => {
			if (prev.includes(genreId)) {
				return prev.filter((id) => id !== genreId)
			} else {
				return [...prev, genreId]
			}
		})
	}

	const handleSave = () => {
		applyHapticFeedback('info')
		useLibraryStore.getState().setTracksFilters({
			genreIds: selectedGenreIds.length > 0 ? selectedGenreIds : undefined,
			isDownloaded: selectedGenreIds.length > 0 ? false : undefined,
		})
		libraryStackNavigation.goBack()
	}

	const handleClear = () => {
		applyHapticFeedback('info')
		setSelectedGenreIds([])
		useLibraryStore.getState().setTracksFilters({
			genreIds: undefined,
		})
	}

	const allLoadedGenreIds = genres?.map((g) => g.Id!).filter(Boolean) ?? []
	const allSelected =
		allLoadedGenreIds.length > 0 && selectedGenreIds.length === allLoadedGenreIds.length

	const handleSelectAll = () => {
		applyHapticFeedback('info')
		setSelectedGenreIds([...allLoadedGenreIds])
	}

	if (isPending && !genres) {
		return (
			<View layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
				<Spinner size='large' />
			</View>
		)
	}

	return (
		<View className='bg-background' layout={{ flex: 1 }}>
			<View
				layout={{
					flexDirection: 'row',
					justifyContent: 'space-between',
					alignItems: 'center',
					padding: spaceTokens['4'],
				}}>
				<Button
					variant='outlined'
					size='sm'
					layout={HEADER_BUTTON_LAYOUT}
					onPress={libraryStackNavigation.goBack}>
					<ButtonLabel>{t('common.cancel')}</ButtonLabel>
				</Button>
				<JText
					fontSize='6'
					fontWeight='6'
					{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}>
					{t('genres.title')}
				</JText>
				<Button
					variant='outlined'
					size='sm'
					layout={HEADER_BUTTON_LAYOUT}
					onPress={handleClear}
					disabled={selectedGenreIds.length === 0}
					className={selectedGenreIds.length === 0 ? 'opacity-[0.35]' : undefined}>
					<ButtonLabel>{t('common.clear')}</ButtonLabel>
				</Button>
			</View>
			<View className={backgroundColorClass.borderColor} layout={BORDER_LAYOUT} />

			<RecycledList<BaseItemDto | string>
				layout={{ flex: 1 }}
				data={flattenedGenres}
				keyExtractor={(item, index) =>
					typeof item === 'string' ? `header-${item}` : (item.Id ?? `genre-${index}`)
				}
				getItemType={(item) => (typeof item === 'string' ? 'letter' : 'genre')}
				renderItem={({ item }) =>
					typeof item === 'string' ? (
						<LetterHeader letter={item} />
					) : (
						<GenreRow
							genre={item}
							selected={selectedGenreIds.includes(item.Id!)}
							onToggle={toggleGenre}
						/>
					)
				}
				ListHeaderComponent={
					<SelectAllRow
						count={genres != null ? allLoadedGenreIds.length : undefined}
						allSelected={allSelected}
						onPress={handleSelectAll}
					/>
				}
				estimatedItemSize={70}
				onEndReached={() => {
					if (hasNextPage && !isFetchingNextPage) {
						fetchNextPage()
					}
				}}
				ListEmptyComponent={
					<View
						layout={{
							alignItems: 'center',
							justifyContent: 'center',
							padding: spaceTokens['4'],
						}}>
						<JText color='borderColor' {...sizableTextMetrics('3')}>
							{t('genres.none')}
						</JText>
					</View>
				}
			/>

			{selectedGenreIds.length > 0 && (
				<>
					<View className={backgroundColorClass.borderColor} layout={BORDER_LAYOUT} />
					<View
						layout={{
							flexDirection: 'row',
							justifyContent: 'space-evenly',
							alignItems: 'center',
							padding: spaceTokens['4'],
						}}>
						<JText
							fontWeight='6'
							color='primary'
							{...sizableTextMetrics('3', undefined, bodyLineHeights['3'])}>
							{`${selectedGenreIds.length} selected`}
						</JText>
						<Button
							variant='outlined'
							size='sm'
							layout={APPLY_BUTTON_LAYOUT}
							borderColor='primary'
							onPress={handleSave}>
							<JText fontSize='3' color='primary' fontWeight='6'>
								{t('common.apply')}
							</JText>
						</Button>
					</View>
				</>
			)}
		</View>
	)
}
