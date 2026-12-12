import type { RefObject } from 'react'
import type { SearchBarCommands } from 'nitro-ui-navigation'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { KeyboardInput } from '../../theme/keyboard-taps'

export const SEARCH_DEBOUNCE_MS = 500

/**
 * Splits search results into the artists shown in the header row and the items shown in the list.
 */
export function groupSearchResults(items: BaseItemDto[] | undefined) {
	return {
		artistResults: items?.filter((result) => result.Type === BaseItemKind.MusicArtist),
		nonArtistResults: items?.filter((result) => result.Type !== BaseItemKind.MusicArtist),
	}
}

/**
 * @returns The list item type, so audio rows and other rows are recycled separately
 */
export function getSearchItemType(item: BaseItemDto) {
	return item.Type === BaseItemKind.Audio ? 'song' : 'item'
}

export const searchRowKey = (item: BaseItemDto, index: number) => `${item.Id}-${index}`

/**
 * Applies `inputValue` as the search string once it has been stable for the debounce delay.
 *
 * @returns A function that cancels the pending update
 */
export function scheduleSearchString(
	inputValue: string | undefined,
	setSearchString: (searchString: string | undefined) => void,
) {
	const timeout = setTimeout(() => {
		setSearchString(inputValue || undefined)
	}, SEARCH_DEBOUNCE_MS)
	return () => clearTimeout(timeout)
}

/** Kept out of the component: the React Compiler rejects a getter in an object literal. */
export function searchBarKeyboardInput(ref: RefObject<SearchBarCommands | null>): KeyboardInput {
	return {
		get isFocused() {
			return ref.current?.isFocused ?? false
		},
		blur: () => ref.current?.blur(),
	}
}
