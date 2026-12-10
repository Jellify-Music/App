import type { RefObject } from 'react'
import { View, type TextInputRef } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Input from '../Global/utils/Input'
import HorizontalCardList from '../Global/components/horizontal-list'
import ItemCard from '../Global/components/Card'
import JText from '../Global/components/text'
import type { SearchStackNavigation } from './types'
import { formatArtistName } from '../../utils/formatting/artist-names'
import { openContextSheet } from '../../stores/context'
import { lineBoxMetrics, spaceTokens } from '../../theme/tokens'

interface SearchHeaderProps {
	showInput: boolean
	inputRef: RefObject<TextInputRef | null>
	inputValue: string | undefined
	onChangeText: (value: string | undefined) => void
	artistResults: BaseItemDto[] | undefined
	navigation: SearchStackNavigation
}

export function SearchHeader({
	showInput,
	inputRef,
	inputValue,
	onChangeText,
	artistResults,
	navigation,
}: SearchHeaderProps): React.JSX.Element {
	const { t } = useTranslation()

	return (
		<View layout={{ paddingHorizontal: spaceTokens['2'] }}>
			{showInput ? (
				<Input
					ref={inputRef}
					placeholder={t('navigation.search')}
					onChangeText={onChangeText}
					value={inputValue}
					testID='search-input'
					accessibilityLabel={t('search.inputLabel')}
					clearButtonMode='always'
				/>
			) : null}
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
