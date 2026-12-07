import type { RefObject } from 'react'
import { View, type TextInputRef } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Input from '../Global/utils/Input'
import HorizontalCardList from '../Global/components/horizontal-list'
import ItemCard from '../Global/components/Card'
import JText from '../Global/components/text'
import type { SearchStackNavigation } from './types'
import type { SEARCH_PLACEHOLDERS } from '../../configs/messaging/search'
import { formatArtistName } from '../../utils/formatting/artist-names'
import { openContextSheet } from '../../stores/context'
import { lineBoxMetrics, spaceTokens } from '../../theme/tokens'

interface SearchHeaderProps {
	inputRef: RefObject<TextInputRef | null>
	placeholder: (typeof SEARCH_PLACEHOLDERS)[number]
	inputValue: string | undefined
	onChangeText: (value: string | undefined) => void
	artistResults: BaseItemDto[] | undefined
	navigation: SearchStackNavigation
}

export function SearchHeader({
	inputRef,
	placeholder,
	inputValue,
	onChangeText,
	artistResults,
	navigation,
}: SearchHeaderProps): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View layout={{ paddingHorizontal: spaceTokens['2'] }}>
			<Input
				ref={inputRef}
				placeholder={t(placeholder)}
				onChangeText={onChangeText}
				value={inputValue}
				testID='search-input'
				accessibilityLabel={t('search.inputLabel')}
				clearButtonMode='always'
			/>
			{artistResults?.length ? (
				<ArtistResults artistResults={artistResults} navigation={navigation} />
			) : null}
		</View>
	)
}

function ArtistResults({
	artistResults,
	navigation,
}: Pick<SearchHeaderProps, 'artistResults' | 'navigation'>): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View accessibilityLabel={t('search.artistResults')}>
			<JText fontSize={28} {...lineBoxMetrics(28, 34)} fontWeight={800}>
				{t('search.results')}
			</JText>

			<HorizontalCardList
				data={artistResults ?? []}
				testID='artist-search-results'
				renderItem={({ index, item: artistResult }) => (
					<ItemCard
						testID={`artist-search-result-${index}`}
						item={artistResult}
						onPress={() => {
							navigation.push('Artist', {
								artist: artistResult,
							})
						}}
						onLongPress={() => {
							openContextSheet({
								item: artistResult,
							})
						}}
						size='10'
						caption={formatArtistName(artistResult.Name)}
					/>
				)}
				slice={false}
			/>
		</View>
	)
}
