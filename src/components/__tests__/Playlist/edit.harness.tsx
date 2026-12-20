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
import { View, type ViewRef } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import { PlaylistTracksQueryKey } from '../../../api/queries/playlist/keys'
import { PlaylistProvider, usePlaylistContext } from '../../../providers/Playlist'
import { reorderEvent } from '../../Global/components/Lists/reorder-geometry'
import { PlaylistHeaderRight } from '../../Playlist'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { deleteLater } from '../../../__tests__/support/fixture-writes'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const SCRATCH_NAME = 'Scratch 43 edit mode'
const MISSING_ID = '00000000000000000000000000000000'

type Context = ReturnType<typeof usePlaylistContext>

let context: Context
let header: ViewRef | null = null

function Probe() {
	context = usePlaylistContext()
	return null
}

const ids = (tracks: BaseItemDto[] | undefined) => tracks?.map(({ Id }) => Id)

describe('Playlist edit mode against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let interceptor = -1
	let requests: { method?: string | undefined; url: URL; data: unknown }[] = []
	let accessToken = ''
	let userId = ''
	let playlist: BaseItemDto
	let trackIds: string[] = []

	const call = async (path: string, init: RequestInit = {}) =>
		fetch(`${SERVER}${path}`, {
			...init,
			headers: {
				Authorization: `MediaBrowser Token="${accessToken}"`,
				'Content-Type': 'application/json',
			},
		})

	const serverIds = async () => {
		const response = await call(`/Playlists/${playlist.Id}/Items?userId=${userId}`)
		const { Items } = (await response.json()) as { Items: BaseItemDto[] }
		return ids(Items)
	}

	const updates = () =>
		requests.filter(
			({ method, url }) => method === 'post' && url.pathname === `/Playlists/${playlist.Id}`,
		)

	async function renderProvider(canEdit = true) {
		await render(
			<QueryClientProvider client={queryClient}>
				<ThemeProvider>
					<PlaylistProvider playlist={playlist} canEdit={canEdit}>
						<Probe />
						<View
							ref={(node) => {
								header = node
							}}
							layout={{ flexDirection: 'row', alignSelf: 'flex-start' }}>
							<PlaylistHeaderRight />
						</View>
					</PlaylistProvider>
				</ThemeProvider>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(ids(context.playlistTracks)).toEqual(trackIds), {
			timeout: 15000,
		})
	}

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		queryClient.clear()

		const audio = (await (
			await call(`/Users/${userId}/Items?IncludeItemTypes=Audio&Recursive=true&Limit=5`)
		).json()) as { Items: BaseItemDto[] }
		trackIds = audio.Items.map(({ Id }) => Id!)
		const id = await deleteLater(
			{ server: SERVER, userId, accessToken },
			call('/Playlists', {
				method: 'POST',
				body: JSON.stringify({
					Name: SCRATCH_NAME,
					Ids: trackIds,
					UserId: userId,
					MediaType: 'Audio',
				}),
			})
				.then((response) => response.json() as Promise<{ Id: string }>)
				.then(({ Id }) => Id),
		)
		playlist = { Id: id, Name: SCRATCH_NAME, Type: 'Playlist' }

		interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
			requests.push({
				method: config.method,
				url: new URL(config.url!, config.baseURL ?? SERVER),
				data: config.data,
			})
			return config
		})
	})

	afterEach(() => {
		requests = []
		queryClient.clear()
	})

	afterAll(async () => {
		AXIOS_INSTANCE.interceptors.request.eject(interceptor)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		queryClient.clear()
	})

	it('removes every track with the removed id and reorders locally without requests', async () => {
		await renderProvider()
		context.setEditing(true)
		await waitFor(() => expect(context.editing).toBe(true))
		requests = []

		context.onReorder(reorderEvent(context.playlistTracks, 0, 2))
		await waitFor(() =>
			expect(ids(context.playlistTracks)).toEqual([
				trackIds[1],
				trackIds[2],
				trackIds[0],
				...trackIds.slice(3),
			]),
		)

		context.onRemoveTrack(context.playlistTracks[1]!)
		await waitFor(() =>
			expect(ids(context.playlistTracks)).toEqual([
				trackIds[1],
				trackIds[0],
				...trackIds.slice(3),
			]),
		)
		expect(updates()).toHaveLength(0)
		expect(await serverIds()).toEqual(trackIds)
	})

	it('reverts the name and tracks and leaves edit mode on cancel', async () => {
		await renderProvider()
		context.setEditing(true)
		await waitFor(() => expect(context.editing).toBe(true))
		context.setNewName('Renamed')
		context.onRemoveTrack(context.playlistTracks[0]!)
		await waitFor(() => expect(context.playlistTracks).toHaveLength(trackIds.length - 1))
		await waitFor(() => expect(context.newName).toBe('Renamed'))

		context.onCancelEditing()
		await waitFor(() => expect(context.editing).toBe(false))
		await waitFor(() => expect(ids(context.playlistTracks)).toEqual(trackIds))
		expect(context.newName).toBe(SCRATCH_NAME)
		expect(updates()).toHaveLength(0)
	})

	it('shows more header-right controls while editing', async () => {
		await renderProvider()
		await waitFor(() => expect(header!.getFrame().width).toBeGreaterThan(0))
		const viewing = header!.getFrame().width
		context.setEditing(true)
		await waitFor(() => expect(header!.getFrame().width).toBeGreaterThan(viewing))
	})

	it('saves the order with one POST /Playlists/{id} and refetches the server order', async () => {
		await renderProvider()
		context.setEditing(true)
		await waitFor(() => expect(context.editing).toBe(true))
		context.onReorder(reorderEvent(context.playlistTracks, 0, trackIds.length - 1))
		context.onRemoveTrack(context.playlistTracks[0]!)
		await waitFor(() => expect(context.playlistTracks).toHaveLength(trackIds.length - 1))
		const expected = ids(context.playlistTracks)
		requests = []

		context.updatePlaylist({
			playlist,
			tracks: context.playlistTracks,
			newName: context.newName,
		})

		await waitFor(() => expect(context.editing).toBe(false), { timeout: 15000 })
		expect(updates()).toHaveLength(1)
		expect(JSON.parse(updates()[0]!.data as string)).toEqual({
			Name: SCRATCH_NAME,
			Ids: expected,
		})
		expect(await serverIds()).toEqual(expected)
		expect(ids(queryClient.getQueryData(PlaylistTracksQueryKey(playlist)))).toEqual(expected)
		await waitFor(() => expect(ids(context.playlistTracks)).toEqual(expected))
		trackIds = expected as string[]
	})

	it('resets the name and tracks to the server state when the save fails', async () => {
		await renderProvider()
		context.setEditing(true)
		await waitFor(() => expect(context.editing).toBe(true))
		context.setNewName('Will not stick')
		context.onRemoveTrack(context.playlistTracks[0]!)
		await waitFor(() => expect(context.playlistTracks).toHaveLength(trackIds.length - 1))

		context.updatePlaylist({
			playlist: { ...playlist, Id: MISSING_ID },
			tracks: context.playlistTracks,
			newName: context.newName,
		})

		await waitFor(() => expect(context.editing).toBe(false), { timeout: 15000 })
		await waitFor(() => expect(ids(context.playlistTracks)).toEqual(trackIds))
		expect(context.newName).toBe(SCRATCH_NAME)
		expect(await serverIds()).toEqual(trackIds)
	})
})
