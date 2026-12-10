import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { View, type TextInputRef } from 'nitro-ui-renderer'
import { useNavigation, type SearchBarCommands } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import { useSearchInputGesture } from '../../hooks/gestures/search'
import ItemRow from '../Global/components/item-row'
import Track from '../Global/components/Track'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import RecycledList from '../Global/components/Lists/recycled-list'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import { registerKeyboardInput } from '../../theme/keyboard-taps'
import useSearchResults from '../../api/queries/search'
import { lineBoxMetrics, sizableParagraphMetrics, spaceTokens } from '../../theme/tokens'
import { SearchHeader } from './header'
import Suggestions from './suggestions'
import { usesNativeSearchField } from './native-search-field'
import type { SearchStackNavigation } from './types'
import { getSearchItemType, groupSearchResults, scheduleSearchString, searchRowKey } from './utils'

export default function Search(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<SearchStackNavigation>()

	/**
	 * Raw text input value from the user, updates immediately as they type
	 */
	const [inputValue, setInputValue] = useState<string | undefined>(undefined)

	/**
	 * Debounced search string that updates 500ms after the user stops typing, used to trigger the search query
	 * which is keyed off of this value for caching.
	 */
	const [searchString, setSearchString] = useState<string | undefined>(undefined)

	const inputRef = useRef<TextInputRef>(null)

	const searchBarRef = useRef<SearchBarCommands>(null)

	useSearchInputGesture({ inputRef: usesNativeSearchField ? searchBarRef : inputRef, navigation })

	useEffect(() => scheduleSearchString(inputValue, setSearchString), [inputValue])

	const { data: items, isFetching: fetchingResults } = useSearchResults(searchString)

	const handleSearchStringUpdate = (value: string | undefined) => {
		setInputValue(value || undefined)
	}

	const handleScrollBeginDrag = () => {
		closeAllSwipeableRows()
	}

	useLayoutEffect(() => {
		if (!usesNativeSearchField) return
		navigation.setOptions({
			headerSearchBarOptions: {
				placeholder: t('navigation.search'),
				testID: 'search-input',
				onChangeText: handleSearchStringUpdate,
				ref: searchBarRef,
			},
		})
	}, [navigation, t, handleSearchStringUpdate])

	useEffect(() => {
		if (!usesNativeSearchField) return
		return registerKeyboardInput({
			get isFocused() {
				return searchBarRef.current?.isFocused ?? false
			},
			blur: () => searchBarRef.current?.blur(),
		})
	}, [])

	const { artistResults, nonArtistResults } = groupSearchResults(items)

	const renderItem = ({ item }: { item: BaseItemDto; index: number }) =>
		item.Type === 'Audio' ? (
			<Track
				showArtwork
				queue={'Suggestions'}
				track={item}
				index={0}
				tracklist={[item]}
				navigation={navigation}
			/>
		) : (
			<ItemRow item={item} />
		)

	return (
		<RecycledList<BaseItemDto>
			ListHeaderComponent={
				<SearchHeader
					showInput={!usesNativeSearchField}
					inputRef={inputRef}
					inputValue={inputValue}
					onChangeText={handleSearchStringUpdate}
					artistResults={artistResults}
					navigation={navigation}
				/>
			}
			ListEmptyComponent={
				<SearchEmpty
					fetching={fetchingResults}
					searchString={searchString}
					hasItems={!!items?.length}
				/>
			}
			data={nonArtistResults ?? []}
			keyExtractor={searchRowKey}
			renderItem={renderItem}
			getItemType={getSearchItemType}
			onScrollBeginDrag={handleScrollBeginDrag}
		/>
	)
}

function SearchEmpty({
	fetching,
	searchString,
	hasItems,
}: {
	fetching: boolean
	searchString: string | undefined
	hasItems: boolean
}): React.JSX.Element | null {
	const { t } = useTranslation()

	if (fetching) {
		return (
			<View
				layout={{
					alignItems: 'center',
					justifyContent: 'center',
					marginTop: spaceTokens['4'],
				}}>
				<Spinner />
			</View>
		)
	}

	if (searchString && !hasItems) {
		return (
			<View
				layout={{
					alignItems: 'center',
					justifyContent: 'center',
					marginTop: spaceTokens['8'],
					gap: spaceTokens['3'],
					paddingHorizontal: spaceTokens['4'],
				}}>
				<JText fontSize={22} {...lineBoxMetrics(22, 26)} fontWeight={600}>
					{t('search.noResults')}
				</JText>
				<JText fontSize='2' textAlign='center' {...sizableParagraphMetrics('2')}>
					{`No results found for "${searchString}". Try a different search term.`}
				</JText>
			</View>
		)
	}

	return searchString ? null : <Suggestions />
}
