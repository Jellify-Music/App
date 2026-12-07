import { useEffect } from 'react'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { DisplayProvider } from '../../../providers/Display/display-provider'
import useJellifyStore from '../../../stores/auth'
import useDiscoverQueries from '../../../api/mutations/discover'
import { RecentlyAddedQueryKey } from '../../../api/queries/recents/keys'
import { PublicPlaylistsQueryKey } from '../../../api/queries/playlist/keys'
import { SuggestionQueryKeys } from '../../../api/queries/suggestions/keys'
import { queryClient } from '../../../api/client'
import { LibrariesQuery } from '../../../api/queries/libraries/queries'
import { MusicLibraryQueryKey } from '../../../api/queries/libraries/keys'
import RecycledList from '../../Global/components/Lists/recycled-list'
import { radiusTokens } from '../../../theme/tokens'
import { DiscoverAlbumScreenType } from '../../../screens/Discover/types'
import {
	hasPress,
	hasTestID,
	pressNested,
	propsOfType,
	recognizerOf,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const album: BaseItemDto = {
	Id: 'album-1',
	Name: 'Album',
	Type: BaseItemKind.MusicAlbum,
	Artists: ['Artist'],
}
const artist: BaseItemDto = {
	Id: 'artist-1',
	Name: 'Artist',
	Type: BaseItemKind.MusicArtist,
	Genres: ['Rock'],
}
const playlist: BaseItemDto = { Id: 'playlist-1', Name: 'Playlist', Type: BaseItemKind.Playlist }

const RENDER_TIMEOUT = { timeout: 15000 }

const infinite = (items: BaseItemDto[]) => ({ pages: [items], pageParams: [0] })

const suggestionKey = (key: SuggestionQueryKeys) => [key, user.id, MusicLibraryQueryKey(undefined)]

const recentlyAddedKey = RecentlyAddedQueryKey(user, undefined)
const artistsKey = suggestionKey(SuggestionQueryKeys.InfiniteArtistSuggestions)
const albumsKey = suggestionKey(SuggestionQueryKeys.InfiniteAlbumSuggestions)
const playlistsKey = PublicPlaylistsQueryKey()

function seed(client: QueryClient) {
	client.setQueryData(recentlyAddedKey, infinite([album]))
	client.setQueryData(playlistsKey, [playlist])
	client.setQueryData(artistsKey, infinite([artist]))
	client.setQueryData(albumsKey, infinite([album]))
}

const currentRoute = () => (navigationRef.isReady() ? navigationRef.getCurrentRoute() : undefined)

const currentRouteName = () => currentRoute()?.name

async function renderDiscover(client: QueryClient) {
	useJellifyStore.getState().setUser(user)
	recordPresses()
	await render(
		<QueryClientProvider client={client}>
			<DisplayProvider>
				<Root />
			</DisplayProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), RENDER_TIMEOUT)
	navigationRef.dispatch(CommonActions.navigate('DiscoverTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Discover'), RENDER_TIMEOUT)
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('Discover', () => {
	it('renders the four sections with their testIDs', async () => {
		const client = new QueryClient()
		seed(client)
		await renderDiscover(client)
		for (const id of [
			'discover-recently-added',
			'discover-public-playlists',
			'discover-suggested-artists',
			'discover-suggested-albums',
		]) {
			await waitFor(() => expect(hasTestID(id)).toBe(true), RENDER_TIMEOUT)
		}
		await waitFor(() => expect(hasTestID('suggested-artist-item-0')).toBe(true), RENDER_TIMEOUT)
		expect(hasPress('Recently Added')).toBe(true)
		expect(hasPress('Playlists on Jellyfin')).toBe(true)
		expect(hasPress('Artists for You')).toBe(true)
		expect(hasPress('More from the Vault')).toBe(true)
	})

	it("pads the list by upstream's getToken('4'), which Tamagui resolves to the radius token", async () => {
		const client = new QueryClient()
		seed(client)
		await renderDiscover(client)
		const list = () =>
			propsOfType(RecycledList).findLast(
				(props) => (props.data as string[] | undefined)?.[0] === 'discover-content',
			)
		await waitFor(() => expect(list()).toBeDefined())
		expect(list()!.contentPadding).toEqual({
			top: radiusTokens['4'],
			bottom: radiusTokens['4'],
		})
	})

	it('hides sections whose data is empty or missing', async () => {
		const client = new QueryClient()
		seed(client)
		client.setQueryData(playlistsKey, [])
		client.setQueryData(albumsKey, infinite([]))
		client.removeQueries({ queryKey: artistsKey })
		await renderDiscover(client)
		await waitFor(() => expect(hasTestID('discover-recently-added')).toBe(true))
		expect(hasTestID('discover-public-playlists')).toBe(false)
		expect(hasTestID('discover-suggested-albums')).toBe(false)
		expect(hasTestID('discover-suggested-artists')).toBe(false)
	})

	it('opens the see-all screens from the headers', async () => {
		const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
		seed(client)
		await renderDiscover(client)
		const headers: [string, string, object | undefined, string][] = [
			[
				'Recently Added',
				'Albums',
				{ type: DiscoverAlbumScreenType.RecentlyAdded },
				'musicalbum-item-0',
			],
			['Playlists on Jellyfin', 'PublicPlaylists', undefined, 'playlist-item-0'],
			['Artists for You', 'SuggestedArtists', undefined, 'musicartist-item-0'],
			[
				'More from the Vault',
				'Albums',
				{ type: DiscoverAlbumScreenType.Suggested },
				'musicalbum-item-0',
			],
		]
		for (const [title] of headers) {
			await waitFor(() => expect(hasPress(title)).toBe(true), RENDER_TIMEOUT)
		}
		const recognizers = headers.map(
			([title]) => recognizerOf(title) as unknown as Parameters<typeof pressNested>[0],
		)
		for (const [index, [, route, params, row]] of headers.entries()) {
			resetPresses()
			pressNested(recognizers[index])
			await waitFor(() => expect(currentRouteName()).toBe(route), RENDER_TIMEOUT)
			expect(currentRoute()?.params).toEqual(params)
			await waitFor(() => expect(hasTestID(row)).toBe(true), RENDER_TIMEOUT)
			navigationRef.dispatch(CommonActions.goBack())
			await waitFor(() => expect(currentRouteName()).toBe('Discover'), RENDER_TIMEOUT)
		}
	})

	it('refetches the four queries when refreshing', async () => {
		const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
		seed(client)
		useJellifyStore.getState().setUser(user)
		queryClient.setQueryData(LibrariesQuery().queryKey, [{ Id: 'library-1' }])
		let refresh: (() => Promise<unknown>) | undefined
		function Probe() {
			const { mutateAsync } = useDiscoverQueries()
			useEffect(() => {
				refresh = mutateAsync
			}, [mutateAsync])
			return null
		}
		await render(
			<QueryClientProvider client={client}>
				<Probe />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(refresh).toBeDefined())
		const keys = [recentlyAddedKey, playlistsKey, artistsKey, albumsKey].map((key) =>
			JSON.stringify(key),
		)
		const fetched = new Set<string>()
		const unsubscribe = client.getQueryCache().subscribe((event) => {
			if (event.type === 'updated' && event.action.type === 'fetch') {
				fetched.add(JSON.stringify(event.query.queryKey))
			}
		})
		const result = (await refresh!()) as PromiseSettledResult<unknown>[]
		unsubscribe()
		expect(result).toHaveLength(4)
		expect([...fetched].sort()).toEqual([...keys].sort())
	})
})
