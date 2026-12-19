import { afterEach, beforeEach, describe, expect, it, jest } from 'bun:test'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import {
	SEARCH_DEBOUNCE_MS,
	searchRowKey,
	getSearchItemType,
	groupSearchResults,
	scheduleSearchString,
	searchBarKeyboardInput,
} from '../../Search/utils'

const item = (Id: string, Type: BaseItemKind): BaseItemDto => ({ Id, Type })

describe('groupSearchResults', () => {
	it('puts artists in the header row and keeps server order for the rest', () => {
		const result = groupSearchResults([
			item('album', BaseItemKind.MusicAlbum),
			item('artist-1', BaseItemKind.MusicArtist),
			item('song', BaseItemKind.Audio),
			item('artist-2', BaseItemKind.MusicArtist),
			item('playlist', BaseItemKind.Playlist),
		])

		expect(result.artistResults?.map(({ Id }) => Id)).toEqual(['artist-1', 'artist-2'])
		expect(result.nonArtistResults?.map(({ Id }) => Id)).toEqual(['album', 'song', 'playlist'])
	})

	it('returns undefined groups while there is no data', () => {
		expect(groupSearchResults(undefined)).toEqual({
			artistResults: undefined,
			nonArtistResults: undefined,
		})
	})
})

describe('getSearchItemType', () => {
	it('recycles audio rows apart from the others', () => {
		expect(getSearchItemType(item('a', BaseItemKind.Audio))).toBe('song')
		expect(getSearchItemType(item('a', BaseItemKind.MusicAlbum))).toBe('item')
		expect(getSearchItemType(item('a', BaseItemKind.Playlist))).toBe('item')
	})
})

describe('searchRowKey', () => {
	it('keys items by id and index', () => {
		expect(searchRowKey(item('album', BaseItemKind.MusicAlbum), 3)).toBe('album-3')
	})
})

describe('scheduleSearchString', () => {
	it('debounces for at most 150 ms, a deliberate speed deviation from upstream (500 ms)', () => {
		expect(SEARCH_DEBOUNCE_MS).toBeLessThanOrEqual(150)
	})

	beforeEach(() => {
		jest.useFakeTimers()
	})

	afterEach(() => {
		jest.useRealTimers()
	})

	it('applies the value once the debounce delay has passed', () => {
		const apply = jest.fn()
		scheduleSearchString('bowie', apply)

		jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1)
		expect(apply).not.toHaveBeenCalled()

		jest.advanceTimersByTime(1)
		expect(apply).toHaveBeenCalledTimes(1)
		expect(apply).toHaveBeenCalledWith('bowie')
	})

	it('only applies the last value when each keystroke cancels the previous schedule', () => {
		const apply = jest.fn()
		let cancel = scheduleSearchString('b', apply)

		for (const value of ['bo', 'bow', 'bowi']) {
			jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50)
			cancel()
			cancel = scheduleSearchString(value, apply)
		}
		jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS)

		expect(apply).toHaveBeenCalledTimes(1)
		expect(apply).toHaveBeenCalledWith('bowi')
	})

	it('applies an empty value as undefined', () => {
		const apply = jest.fn()
		scheduleSearchString('', apply)
		jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS)

		expect(apply).toHaveBeenCalledWith(undefined)
	})
})

describe('searchBarKeyboardInput', () => {
	it('reads the search bar when asked rather than when created', () => {
		const ref = { current: null as { isFocused: boolean; blur: () => void } | null }
		const input = searchBarKeyboardInput(ref as never)

		expect(input.isFocused).toBe(false)

		const blur = jest.fn()
		ref.current = { isFocused: true, blur }

		expect(input.isFocused).toBe(true)
		input.blur()
		expect(blur).toHaveBeenCalledTimes(1)
	})
})
