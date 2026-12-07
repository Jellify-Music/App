import { useEffect } from 'react'
import { View } from 'nitro-ui-renderer'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'
import { useTranslation } from 'react-i18next'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import RadioGroup from '../Global/components/radio-group'
import JText from '../Global/components/text'
import { RadioGroupItemWithLabel } from '../Global/utils/radio-group-item-with-label'
import useLibraryStore, { type LibraryTab } from '../../stores/library'
import { bodyLineHeights, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import { applyHapticFeedback } from '../../utils/haptics'

type SortByLabel =
	'track' | 'album' | 'artist' | 'dateAdded' | 'playCount' | 'releaseDate' | 'runtime'

type SortOrderLabel = 'oldest' | 'newest' | 'lowest' | 'highest' | 'ascending' | 'descending'

const TRACK_SORT_OPTIONS: { value: ItemSortBy; label: SortByLabel }[] = [
	{ value: ItemSortBy.Name, label: 'track' },
	{ value: ItemSortBy.Album, label: 'album' },
	{ value: ItemSortBy.Artist, label: 'artist' },
	{ value: ItemSortBy.DateCreated, label: 'dateAdded' },
	{ value: ItemSortBy.PlayCount, label: 'playCount' },
	{ value: ItemSortBy.PremiereDate, label: 'releaseDate' },
	{ value: ItemSortBy.Runtime, label: 'runtime' },
]

const ALBUM_SORT_OPTIONS: { value: ItemSortBy; label: SortByLabel }[] = [
	{ value: ItemSortBy.SortName, label: 'album' },
	{ value: ItemSortBy.Artist, label: 'artist' },
	{ value: ItemSortBy.DateCreated, label: 'dateAdded' },
	{ value: ItemSortBy.PremiereDate, label: 'releaseDate' },
]

const ARTIST_SORT_OPTIONS: { value: ItemSortBy; label: SortByLabel }[] = [
	{ value: ItemSortBy.SortName, label: 'artist' },
]

export function toLibraryTab(tab: string | undefined): LibraryTab {
	const lower = tab?.toLowerCase()
	return lower === 'albums' || lower === 'artists' ? lower : 'tracks'
}

export function getSortByOptionsForTab(
	tab: LibraryTab,
): { value: ItemSortBy; label: SortByLabel }[] {
	switch (tab) {
		case 'albums':
			return ALBUM_SORT_OPTIONS
		case 'artists':
			return ARTIST_SORT_OPTIONS
		default:
			return TRACK_SORT_OPTIONS
	}
}

const headingMetrics = sizableTextMetrics('3', undefined, bodyLineHeights['3'])

const DATE_SORT_BY: ItemSortBy[] = [ItemSortBy.DateCreated, ItemSortBy.PremiereDate]
const NUMERIC_SORT_BY: ItemSortBy[] = [ItemSortBy.PlayCount, ItemSortBy.Runtime]

export function getSortOrderLabels(sortBy: ItemSortBy): {
	ascending: SortOrderLabel
	descending: SortOrderLabel
} {
	if (DATE_SORT_BY.includes(sortBy)) {
		return { ascending: 'oldest', descending: 'newest' }
	}
	if (NUMERIC_SORT_BY.includes(sortBy)) {
		return { ascending: 'lowest', descending: 'highest' }
	}
	return { ascending: 'ascending', descending: 'descending' }
}

export default function SortOptions({
	currentTab,
}: {
	currentTab?: 'Tracks' | 'Albums' | 'Artists'
}): React.JSX.Element {
	const { t } = useTranslation()

	const bottom = useSheetBottomInset()

	const tab = toLibraryTab(currentTab)
	const { getSortBy, getSortDescending, setSortBy, setSortDescending } = useLibraryStore()
	const sortByOptions = getSortByOptionsForTab(tab)
	const currentSortBy = getSortBy(tab)
	const effectiveSortBy = sortByOptions.some((o) => o.value === currentSortBy)
		? currentSortBy
		: sortByOptions[0]!.value
	const sortDescending = getSortDescending(tab)
	const sortOrderLabels = getSortOrderLabels(effectiveSortBy)

	const handleSortByChange = (value: string) => {
		applyHapticFeedback('info')
		setSortBy(tab, value as ItemSortBy)
	}

	const handleSortOrderChange = (value: string) => {
		applyHapticFeedback('info')
		setSortDescending(tab, value === 'descending')
	}

	// When opening the sheet, if stored sort is not in allowed options (e.g. after tab-specific change), persist the fallback
	useEffect(() => {
		if (effectiveSortBy !== currentSortBy) {
			setSortBy(tab, effectiveSortBy)
		}
	}, [tab, effectiveSortBy, currentSortBy, setSortBy])

	return (
		<View
			layout={{
				padding: spaceTokens['4'],
				marginBottom: bottom,
				gap: spaceTokens['4'],
			}}>
			<View layout={{ gap: spaceTokens['2'] }}>
				<JText
					fontWeight='6'
					fontSize='3'
					lineHeight={headingMetrics.lineHeight}
					layout={{ ...headingMetrics.layout, marginBottom: spaceTokens['2'] }}>
					{t('sort.sortBy')}
				</JText>
				<RadioGroup value={effectiveSortBy} onValueChange={handleSortByChange}>
					<View layout={{ gap: spaceTokens['2'] }}>
						{sortByOptions.map((option) => (
							<RadioGroupItemWithLabel
								key={option.value}
								size='4'
								value={option.value}
								label={t(`sort.by.${option.label}`)}
							/>
						))}
					</View>
				</RadioGroup>
			</View>

			<View layout={{ gap: spaceTokens['2'] }}>
				<JText
					fontWeight='6'
					fontSize='3'
					lineHeight={headingMetrics.lineHeight}
					layout={{ ...headingMetrics.layout, marginBottom: spaceTokens['2'] }}>
					{t('sort.sortOrder')}
				</JText>
				<RadioGroup
					value={sortDescending ? 'descending' : 'ascending'}
					onValueChange={handleSortOrderChange}
					gap='3'>
					<View layout={{ gap: spaceTokens['2'] }}>
						<RadioGroupItemWithLabel
							size='4'
							value='ascending'
							label={t(`sort.order.${sortOrderLabels.ascending}`)}
						/>
						<RadioGroupItemWithLabel
							size='4'
							value='descending'
							label={t(`sort.order.${sortOrderLabels.descending}`)}
						/>
					</View>
				</RadioGroup>
			</View>
		</View>
	)
}
