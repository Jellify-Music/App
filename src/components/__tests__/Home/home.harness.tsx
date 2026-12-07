import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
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
import RecycledList from '../../Global/components/Lists/recycled-list'
import { radiusTokens } from '../../../theme/tokens'
import {
	hasPress,
	press,
	propsOfType,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const artist: BaseItemDto = {
	Id: 'artist-1',
	Name: 'Artist',
	Type: BaseItemKind.MusicArtist,
	Genres: ['Rock;Pop'],
}
const track: BaseItemDto = {
	Id: 'track-1',
	Name: 'Song',
	Type: BaseItemKind.Audio,
	Artists: ['Artist'],
}
const playlist: BaseItemDto = { Id: 'playlist-1', Name: 'Playlist', Type: BaseItemKind.Playlist }

const infinite = (items: BaseItemDto[]) => ({ pages: [items], pageParams: [0] })

function seed(client: QueryClient, empty = false) {
	client.setQueryData(RecentlyPlayedArtistsQueryKey(user, undefined), infinite([artist]))
	client.setQueryData(
		RecentlyPlayedTracksQueryKey(user, undefined),
		infinite(empty ? [] : [track]),
	)
	client.setQueryData(UserPlaylistsQueryKey(user), [playlist])
	client.setQueryData(FrequentlyPlayedArtistsQueryKey(user, undefined), infinite([artist]))
	client.setQueryData(FrequentlyPlayedTracksQueryKey(user, undefined), infinite([track]))
}

const currentRouteName = () =>
	navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

async function renderHome(client: QueryClient) {
	useJellifyStore.getState().setUser(user)
	recordPresses()
	await render(
		<QueryClientProvider client={client}>
			<DisplayProvider>
				<Root />
			</DisplayProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('Home', () => {
	it('shows the five section headers and opens their see-all screens', async () => {
		const client = new QueryClient()
		seed(client)
		await renderHome(client)
		const headers: [string, string][] = [
			['Recent Artists', 'RecentArtists'],
			['Play it again', 'RecentTracks'],
			['Your Playlists', 'RecentPlaylists'],
			['Most Played', 'MostPlayedArtists'],
			['On Repeat', 'MostPlayedTracks'],
		]
		for (const [title, route] of headers) {
			await waitFor(() => expect(hasPress(title)).toBe(true))
			press(title)
			await waitFor(() => expect(currentRouteName()).toBe(route))
			navigationRef.dispatch(CommonActions.goBack())
			await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		}
	})

	it("pads the list by upstream's getToken('2'), which Tamagui resolves to the radius token", async () => {
		const client = new QueryClient()
		seed(client)
		await renderHome(client)
		const list = () =>
			propsOfType(RecycledList).findLast(
				(props) => (props.data as string[] | undefined)?.[0] === 'home-content',
			)
		await waitFor(() => expect(list()).toBeDefined())
		expect(list()!.contentPadding).toEqual({
			top: radiusTokens['2'],
			bottom: radiusTokens['2'],
		})
	})

	it('keeps the header of a section whose data is an empty array and hides undefined data', async () => {
		const client = new QueryClient()
		seed(client, true)
		client.removeQueries({ queryKey: FrequentlyPlayedTracksQueryKey(user, undefined) })
		await renderHome(client)
		await waitFor(() => expect(hasPress('Play it again')).toBe(true))
		expect(hasPress('Recent Artists')).toBe(true)
		expect(hasPress('On Repeat')).toBe(false)
	})
})
