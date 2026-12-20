import '../../../__tests__/support/app-setup'
import { QueryClientProvider } from '@tanstack/react-query'
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import { UserPlaylistsQueryKey, PlaylistTracksQueryKey } from '../../../api/queries/playlist/keys'
import { UserPlaylistsQuery } from '../../../api/queries/playlist/queries'
import { fetchPlaylistTracks } from '../../../api/queries/playlist/utils'
import AddToPlaylistSheet from '../../AddToPlaylist'
import { closeAddToPlaylistSheet, openAddToPlaylistSheet } from '../../../stores/add-to-playlist'
import useJellifyStore from '../../../stores/auth'
import { getUser } from '../../../stores/auth/utils'
import { storage } from '../../../constants/storage'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasPress,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import {
	fixtureRequest,
	undoLater,
	type FixtureUser,
} from '../../../__tests__/support/fixture-writes'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const rowLabel = (playlist: BaseItemDto, count: number) => `${playlist.Name}${count} tracks`

const cachedTrackIds = (playlist: BaseItemDto) =>
	queryClient.getQueryData<BaseItemDto[]>(PlaylistTracksQueryKey(playlist))?.map(({ Id }) => Id)

const cachedPlaylistIds = () =>
	queryClient.getQueryData<BaseItemDto[]>(UserPlaylistsQueryKey(getUser()))?.map(({ Id }) => Id)

async function renderSheet() {
	await render(
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					<AddToPlaylistSheet />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

describe('Add to playlist sheet against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let fixture: FixtureUser
	let playlists: BaseItemDto[] = []
	let track: BaseItemDto

	const removeFromServer = async (playlist: BaseItemDto, trackId: string) => {
		const path = `/Playlists/${playlist.Id}/Items`
		const response = await fixtureRequest(fixture, `${path}?userId=${fixture.userId}`)
		const { Items } = (await response.json()) as { Items: BaseItemDto[] }
		const entryIds = Items.filter(({ Id }) => Id === trackId).map(
			({ PlaylistItemId }) => PlaylistItemId,
		)
		if (entryIds.length > 0)
			await fixtureRequest(fixture, `${path}?entryIds=${entryIds.join(',')}`, {
				method: 'DELETE',
			})
	}

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		fixture = { server: SERVER, userId: data.User!.Id!, accessToken: data.AccessToken! }
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'demo', accessToken: data.AccessToken! },
			library: undefined,
		})
		queryClient.clear()

		playlists = await queryClient.query({ ...UserPlaylistsQuery(), staleTime: 0 })
		const last = playlists[playlists.length - 1]!
		const inLast = new Set((await fetchPlaylistTracks(last.Id!)).map(({ Id }) => Id))
		const { data: tracks } = await getLibraryApi(
			JellyfinInfo.createApi(SERVER, data.AccessToken!, AXIOS_INSTANCE),
		).getItems({
			userId: data.User!.Id!,
			includeItemTypes: ['Audio'],
			recursive: true,
			limit: 50,
		})
		track = tracks.Items!.find(({ Id }) => !inLast.has(Id))!
	})

	afterEach(() => {
		closeAddToPlaylistSheet()
		stopRecordingPresses()
	})

	afterAll(async () => {
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		queryClient.clear()
	})

	it('lists the user playlists with their track counts', async () => {
		recordPresses()
		await renderSheet()
		openAddToPlaylistSheet({ tracks: [track] })

		for (const playlist of playlists) {
			const count = (await fetchPlaylistTracks(playlist.Id!)).length
			await waitFor(() => expect(hasPress(rowLabel(playlist, count))).toBe(true))
		}
	})

	it('adds the tracks to a playlist, moves it to the top, and removes them again', async () => {
		const playlist = playlists[playlists.length - 1]!
		const count = (await fetchPlaylistTracks(playlist.Id!)).length
		undoLater(() => removeFromServer(playlist, track.Id!))
		// With the rows' tracks already cached by the test before, the recycled list binds its rows
		// twice and the press recorder keeps the labels of the first binding, so a label can point
		// at another playlist's row. Start from the cold cache a newly opened sheet has.
		for (const each of playlists)
			queryClient.removeQueries({ queryKey: PlaylistTracksQueryKey(each) })

		recordPresses()
		await renderSheet()
		openAddToPlaylistSheet({ tracks: [track] })
		await waitFor(() => expect(hasPress(rowLabel(playlist, count))).toBe(true))

		press(rowLabel(playlist, count))
		await waitFor(() => expect(cachedTrackIds(playlist)).toContain(track.Id))
		expect(cachedPlaylistIds()?.[0]).toBe(playlist.Id)
		expect((await fetchPlaylistTracks(playlist.Id!)).map(({ Id }) => Id)).toContain(track.Id)

		await waitFor(() => expect(hasPress(rowLabel(playlist, count + 1))).toBe(true))
		press(rowLabel(playlist, count + 1))
		await waitFor(() => expect(cachedTrackIds(playlist)).not.toContain(track.Id))
		expect(cachedTrackIds(playlist)).toHaveLength(count)
	})
})
