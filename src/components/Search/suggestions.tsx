import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import ItemRow from '../Global/components/item-row'
import ItemCard from '../Global/components/Card'
import HorizontalCardList from '../Global/components/horizontal-list'
import Track from '../Global/components/Track'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import { useSearchSuggestions } from '../../api/queries/suggestions'
import { pickRandomItemFromArray } from '../../utils/parsing/random'
import { SEARCH_PLACEHOLDERS } from '../../configs/messaging/search'
import { formatArtistName } from '../../utils/formatting/artist-names'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import { sizableTextLineBox, sizableTextMetrics, sizeTokens, spaceTokens } from '../../theme/tokens'
import { groupSearchResults } from './utils'
import type { SearchStackNavigation } from './types'

const CARD_HEIGHT =
	spaceTokens['2'] + sizeTokens['8'] + spaceTokens['1'] + sizableTextLineBox + spaceTokens['4']

interface SuggestionsHeaderProps {
	suggestions?: BaseItemDto[]
}

function SuggestionsHeader({ suggestions }: SuggestionsHeaderProps): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<SearchStackNavigation>()

	const { artistResults: suggestedArtists } = groupSearchResults(suggestions)

	const renderItem = ({ item: suggestedArtist }: { item: BaseItemDto }) => (
		<ItemCard
			item={suggestedArtist}
			onPress={() => {
				navigation.push('Artist', {
					artist: suggestedArtist,
				})
			}}
			size='8'
			caption={formatArtistName(suggestedArtist.Name)}
		/>
	)

	return (
		<View
			accessibilityLabel={t('search.suggestedArtists')}
			layout={{ marginTop: spaceTokens['2'], paddingHorizontal: spaceTokens['2'] }}>
			<JText fontWeight='6' fontSize='4' {...sizableTextMetrics('4')}>
				{t('search.suggestions')}
			</JText>

			<HorizontalCardList
				data={suggestedArtists ?? []}
				renderItem={renderItem}
				layout={{
					height: suggestedArtists?.length ? CARD_HEIGHT : 0,
					flex: 0,
					overflow: 'hidden',
				}}
			/>
		</View>
	)
}

interface EmptyStateProps {
	isFetching: boolean
}

/**
 * Picked once at module load so the placeholder is stable across renders and
 * across the lifetime of the screen.
 */
const PLACEHOLDER = pickRandomItemFromArray(SEARCH_PLACEHOLDERS)

function EmptyState({ isFetching }: EmptyStateProps): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View layout={{ alignItems: 'center', justifyContent: 'center', gap: spaceTokens['2'] }}>
			<JText fontSize='3' textAlign='center' {...sizableTextMetrics('3')}>
				{t(PLACEHOLDER)}
			</JText>
			{isFetching && <Spinner color='primary' />}
		</View>
	)
}

export default function Suggestions(): React.JSX.Element {
	const { data: suggestions, isPending: fetchingSuggestions } = useSearchSuggestions()

	const navigation = useNavigation<SearchStackNavigation>()

	const renderItem = (item: BaseItemDto, index: number) =>
		item.Type === 'Audio' ? (
			<Track
				key={ItemKeyExtractor(item, index)}
				showArtwork
				queue={'Suggestions'}
				track={item}
				index={0}
				tracklist={[item]}
				navigation={navigation}
			/>
		) : (
			<ItemRow key={ItemKeyExtractor(item, index)} item={item} />
		)

	const { nonArtistResults: filteredSuggestions } = groupSearchResults(suggestions)

	return (
		<View>
			{/* Upstream nests a List here; a nested vertical List collapses to 0 height in a List row (#484) */}
			<SuggestionsHeader suggestions={suggestions} />
			{filteredSuggestions?.length ? (
				filteredSuggestions.map(renderItem)
			) : (
				<EmptyState isFetching={fetchingSuggestions} />
			)}
		</View>
	)
}
