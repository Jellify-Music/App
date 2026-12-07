import React from 'react'
import { useNavigation } from '@react-navigation/core'
import { View } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { useTranslation } from 'react-i18next'
import useLibraryStore from '../../stores/library'
import type { FiltersProps } from './types'
import Button from '../Global/utils/button'
import { CheckboxWithLabel } from '../Global/utils/checkbox-with-label'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import type LibraryStackParamList from '../../screens/Library/types'
import type { NativeStackNavigationProp } from '../../screens/types'
import { applyHapticFeedback } from '../../utils/haptics'
import { spaceTokens } from '../../theme/tokens'

const ROW_LAYOUT = {
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'space-between',
} as const

const BUTTON_LAYOUT = {
	flexGrow: 1,
	height: 51,
	paddingHorizontal: spaceTokens['3-5'],
	justifyContent: 'space-between',
} as const

export default function Filters({ currentTab }: FiltersProps): React.JSX.Element {
	const { t } = useTranslation()

	const { bottom } = useWindowSafeAreaInsets()

	const libraryStackNavigation = useNavigation<NativeStackNavigationProp<LibraryStackParamList>>()

	const { filters, setTracksFilters, setAlbumsFilters, setArtistsFilters } = useLibraryStore()
	if (!currentTab || currentTab === 'Playlists') {
		return <></>
	}

	const currentFilters = filters[currentTab.toLowerCase() as 'tracks' | 'albums' | 'artists']
	const isFavorites = currentFilters.isFavorites
	const isDownloaded = currentFilters.isDownloaded ?? false
	const isUnplayed = currentFilters.isUnplayed ?? false
	const selectedGenreIds = currentFilters.genreIds ?? []
	const hasGenresSelected = selectedGenreIds.length > 0
	const yearMin = currentFilters.yearMin
	const yearMax = currentFilters.yearMax
	const hasYearRange = yearMin != null || yearMax != null
	const yearRangeLabel =
		yearMin != null || yearMax != null ? `${yearMin ?? '…'} – ${yearMax ?? '…'}` : null

	const handleFavoritesToggle = (checked: boolean | 'indeterminate') => {
		applyHapticFeedback('info')
		const newValue = checked === true ? true : undefined

		if (currentTab === 'Tracks') {
			setTracksFilters({ isFavorites: newValue })
		} else if (currentTab === 'Albums') {
			setAlbumsFilters({ isFavorites: newValue })
		} else if (currentTab === 'Artists') {
			setArtistsFilters({ isFavorites: newValue })
		}
	}

	const handleDownloadedToggle = (checked: boolean | 'indeterminate') => {
		applyHapticFeedback('info')
		if (currentTab === 'Tracks') {
			const isDownloadedChecked = checked === true
			setTracksFilters({
				isDownloaded: isDownloadedChecked,
				// Unselect unplayed when downloaded is selected
				isUnplayed: undefined,
			})
		}
	}

	const isTracksTab = currentTab === 'Tracks'

	const handleGenreSelect = () => {
		applyHapticFeedback('info')
		libraryStackNavigation.navigate('GenreSelection')
	}

	const handleYearRangeSelect = () => {
		applyHapticFeedback('info')
		libraryStackNavigation.navigate('YearSelection', {
			tab: currentTab === 'Tracks' || currentTab === 'Albums' ? currentTab : 'Tracks',
		})
	}

	const handleUnplayedToggle = (checked: boolean | 'indeterminate') => {
		applyHapticFeedback('info')
		if (currentTab === 'Tracks') {
			const isUnplayedChecked = checked === true
			setTracksFilters({
				isUnplayed: isUnplayedChecked,
				// Unselect downloaded when unplayed is selected
				isDownloaded: false,
			})
		}
	}

	return (
		<View
			layout={{
				padding: spaceTokens['4'],
				gap: spaceTokens['4'],
				marginBottom: bottom,
			}}>
			<View layout={ROW_LAYOUT}>
				<CheckboxWithLabel
					id='filter-favorites'
					checked={isFavorites === true}
					onCheckedChange={handleFavoritesToggle}
					label={t('filters.favorites')}
				/>
			</View>

			{isTracksTab && (
				<View layout={ROW_LAYOUT}>
					<CheckboxWithLabel
						id='filter-downloaded'
						checked={isDownloaded}
						onCheckedChange={handleDownloadedToggle}
						label={t('filters.downloaded')}
						disabled={hasGenresSelected}
					/>
				</View>
			)}

			{isTracksTab && (
				<View layout={ROW_LAYOUT}>
					<CheckboxWithLabel
						id='filter-unplayed'
						checked={isUnplayed}
						onCheckedChange={handleUnplayedToggle}
						label={t('filters.unplayed')}
					/>
				</View>
			)}

			{isTracksTab && (
				<View layout={ROW_LAYOUT}>
					<Button
						variant='outlined'
						size='md'
						opacity={0.6}
						layout={BUTTON_LAYOUT}
						onPress={handleGenreSelect}
						disabled={isDownloaded}>
						<JText
							fontSize='4'
							color={
								isDownloaded
									? 'borderColor'
									: hasGenresSelected
										? 'primary'
										: 'neutral'
							}>
							{`Genres ${hasGenresSelected ? `(${selectedGenreIds.length})` : ''}`}
						</JText>
						<Icon
							name={hasGenresSelected ? 'filter-variant' : 'filter'}
							color={hasGenresSelected ? 'primary' : 'borderColor'}
						/>
					</Button>
				</View>
			)}

			{(isTracksTab || currentTab === 'Albums') && (
				<View layout={ROW_LAYOUT}>
					<Button
						variant='outlined'
						size='md'
						opacity={0.6}
						layout={BUTTON_LAYOUT}
						onPress={handleYearRangeSelect}
						disabled={isTracksTab && isDownloaded}>
						<JText
							fontSize='4'
							color={
								isTracksTab && isDownloaded
									? 'borderColor'
									: hasYearRange
										? 'primary'
										: 'neutral'
							}>
							{hasYearRange
								? t('filters.yearRangeWithValue', { range: yearRangeLabel })
								: t('filters.yearRange')}
						</JText>
						<Icon
							name={hasYearRange ? 'filter-variant' : 'filter'}
							color={hasYearRange ? 'primary' : 'borderColor'}
						/>
					</Button>
				</View>
			)}
		</View>
	)
}
