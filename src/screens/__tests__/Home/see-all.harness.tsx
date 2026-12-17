import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../index'
import navigationRef from '../../navigation'
import { DisplayProvider } from '../../../providers/Display/display-provider'
import useJellifyStore from '../../../stores/auth'
import {
	RecentlyPlayedArtistsQueryKey,
	RecentlyPlayedTracksQueryKey,
} from '../../../api/queries/recents/keys'
import {
	FrequentlyPlayedArtistsQueryKey,
	FrequentlyPlayedTracksQueryKey,
} from '../../../api/queries/frequents/keys'
import { UserPlaylistsQueryKey } from '../../../api/queries/playlist/keys'
import {
	hasPress,
	hasTestID,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const artist = (id: string): BaseItemDto => ({
	Id: id,
	Name: `Artist ${id}`,
	Type: BaseItemKind.MusicArtist,
})
const track = (id: string): BaseItemDto => ({
	Id: id,
	Name: `Song ${id}`,
	Type: BaseItemKind.Audio,
	Artists: ['Artist'],
})
const album: BaseItemDto = { Id: 'album-1', Name: 'Album', Type: BaseItemKind.MusicAlbum }
const playlist: BaseItemDto = { Id: 'playlist-1', Name: 'Playlist', Type: BaseItemKind.Playlist }

const infinite = (items: BaseItemDto[]) => ({ pages: [items], pageParams: [0] })

function seed(client: QueryClient) {
	client.setQueryData(
		RecentlyPlayedArtistsQueryKey(user, undefined),
		infinite([artist('r1'), artist('r2')]),
	)
	client.setQueryData(
		RecentlyPlayedTracksQueryKey(user, undefined),
		infinite([track('t1'), album, track('t2')]),
	)
	client.setQueryData(UserPlaylistsQueryKey(user), [playlist])
	client.setQueryData(FrequentlyPlayedArtistsQueryKey(user, undefined), infinite([artist('f1')]))
	client.setQueryData(
		FrequentlyPlayedTracksQueryKey(user, undefined),
		infinite([track('f1'), track('f2')]),
	)
}

const currentRoute = () => (navigationRef.isReady() ? navigationRef.getCurrentRoute() : undefined)

async function renderHome() {
	useJellifyStore.getState().setUser(user)
	recordPresses()
	const client = new QueryClient()
	seed(client)
	await render(
		<QueryClientProvider client={client}>
			<DisplayProvider>
				<Root />
			</DisplayProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRoute()?.name).toBe('HomeScreen'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

const cases: [string, string, string[]][] = [
	['Recent Artists', 'RecentArtists', ['musicartist-item-0', 'musicartist-item-1']],
	['Play it again', 'RecentTracks', ['track-item-0', 'musicalbum-item-1', 'track-item-2']],
	['Your Playlists', 'RecentPlaylists', ['playlist-item-0']],
	['Most Played', 'MostPlayedArtists', ['musicartist-item-0']],
	['On Repeat', 'MostPlayedTracks', ['track-item-0', 'track-item-1']],
]

describe('Home see-all screens', () => {
	for (const [header, route, testIDs] of cases) {
		it(`${header} opens ${route} with its rows`, async () => {
			await renderHome()
			await waitFor(() => expect(hasPress(header)).toBe(true))
			press(header)
			await waitFor(() => expect(currentRoute()?.name).toBe(route))
			for (const id of testIDs) await waitFor(() => expect(hasTestID(id)).toBe(true))
			navigationRef.dispatch(CommonActions.goBack())
			await waitFor(() => expect(currentRoute()?.name).toBe('HomeScreen'))
		})
	}
})
