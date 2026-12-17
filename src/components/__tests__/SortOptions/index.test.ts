import { describe, expect, it } from 'bun:test'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { getSortByOptionsForTab, getSortOrderLabels, toLibraryTab } from '../../SortOptions'

describe('toLibraryTab', () => {
	it('lower-cases albums and artists and defaults to tracks', () => {
		expect(toLibraryTab('Albums')).toBe('albums')
		expect(toLibraryTab('Artists')).toBe('artists')
		expect(toLibraryTab('Tracks')).toBe('tracks')
		expect(toLibraryTab('Playlists')).toBe('tracks')
		expect(toLibraryTab(undefined)).toBe('tracks')
	})
})

describe('getSortByOptionsForTab', () => {
	it('lists the track options with Name for "Track"', () => {
		expect(getSortByOptionsForTab('tracks')).toEqual([
			{ value: ItemSortBy.Name, label: 'track' },
			{ value: ItemSortBy.Album, label: 'album' },
			{ value: ItemSortBy.Artist, label: 'artist' },
			{ value: ItemSortBy.DateCreated, label: 'dateAdded' },
			{ value: ItemSortBy.PlayCount, label: 'playCount' },
			{ value: ItemSortBy.PremiereDate, label: 'releaseDate' },
			{ value: ItemSortBy.Runtime, label: 'runtime' },
		])
	})

	it('lists the album options starting with SortName', () => {
		expect(getSortByOptionsForTab('albums').map((o) => o.value)).toEqual([
			ItemSortBy.SortName,
			ItemSortBy.Artist,
			ItemSortBy.DateCreated,
			ItemSortBy.PremiereDate,
		])
	})

	it('lists only SortName for artists', () => {
		expect(getSortByOptionsForTab('artists')).toEqual([
			{ value: ItemSortBy.SortName, label: 'artist' },
		])
	})
})

describe('getSortOrderLabels', () => {
	it('uses oldest/newest for dates', () => {
		expect(getSortOrderLabels(ItemSortBy.DateCreated)).toEqual({
			ascending: 'oldest',
			descending: 'newest',
		})
		expect(getSortOrderLabels(ItemSortBy.PremiereDate).ascending).toBe('oldest')
	})

	it('uses lowest/highest for numeric sorts', () => {
		expect(getSortOrderLabels(ItemSortBy.PlayCount)).toEqual({
			ascending: 'lowest',
			descending: 'highest',
		})
		expect(getSortOrderLabels(ItemSortBy.Runtime).descending).toBe('highest')
	})

	it('uses ascending/descending otherwise', () => {
		expect(getSortOrderLabels(ItemSortBy.Name)).toEqual({
			ascending: 'ascending',
			descending: 'descending',
		})
	})
})
