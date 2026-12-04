import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import type { JellifyLibrary } from '../../../../../types/JellifyLibrary'
import type { JellifyUser } from '../../../../../types/JellifyUser'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const user = { id: 'user' } as JellifyUser
const setFavoriteButtonState = mock((..._args: unknown[]) => {})

mock.module('../../../../../services/player/utils/favorite-button-state', () => ({
	setFavoriteButtonState,
}))

const { default: useJellifyStore } = await import('../../../../../stores/auth')
const { queryClient } = await import('../../../../client')
const { onFavoriteChanged } = await import('../../../../mutations/favorite/utils/on-change')
const { default: UserDataQueryKey } = await import('../../../../queries/user-data/keys')

const keys = {
	favoriteTracks: ['ALL_TRACKS', 'lib', 'favorites:true'],
	allTracks: ['ALL_TRACKS', 'lib', 'favorites:false'],
	favoriteAlbums: ['InfiniteAlbums', true, 'lib'],
	allAlbums: ['InfiniteAlbums', false, 'lib'],
	favoriteArtists: ['InfiniteArtists', true, undefined, 'lib'],
	allArtists: ['InfiniteArtists', false, undefined, 'lib'],
}

const invalidated = () =>
	Object.entries(keys)
		.filter(([, key]) => queryClient.getQueryState(key)?.isInvalidated)
		.map(([name]) => name)

beforeEach(() => {
	useJellifyStore.setState({
		user,
		library: { musicLibraryId: 'lib' } as JellifyLibrary,
	})
	queryClient.clear()
	setFavoriteButtonState.mockClear()
	Object.values(keys).forEach((key) => queryClient.setQueryData(key, []))
})

describe('onFavoriteChanged', () => {
	test('writes the user data to the cache', () => {
		onFavoriteChanged({ Id: 'a', Type: BaseItemKind.Audio }, { Key: 'k', IsFavorite: true })

		expect(queryClient.getQueryData(UserDataQueryKey(user, 'a'))).toEqual({
			Key: 'k',
			IsFavorite: true,
		})
	})

	test('invalidates only favourite tracks for audio and updates the media button', () => {
		onFavoriteChanged({ Id: 'a', Type: BaseItemKind.Audio }, { Key: 'k', IsFavorite: true })

		expect(invalidated()).toEqual(['favoriteTracks'])
		expect(setFavoriteButtonState).toHaveBeenCalledWith('a', true)
	})

	test('invalidates only favourite albums for albums', () => {
		onFavoriteChanged({ Id: 'a', Type: BaseItemKind.MusicAlbum }, { Key: 'k' })

		expect(invalidated()).toEqual(['favoriteAlbums'])
		expect(setFavoriteButtonState).not.toHaveBeenCalled()
	})

	test('invalidates only favourite artists for artists', () => {
		onFavoriteChanged({ Id: 'a', Type: BaseItemKind.MusicArtist }, { Key: 'k' })

		expect(invalidated()).toEqual(['favoriteArtists'])
	})

	test('skips the media button for audio without user data', () => {
		onFavoriteChanged({ Id: 'a', Type: BaseItemKind.Audio }, undefined)

		expect(setFavoriteButtonState).not.toHaveBeenCalled()
	})
})
