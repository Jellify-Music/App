import { QueryClientProvider } from '@tanstack/react-query'
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	render,
	spyOn,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import AXIOS_INSTANCE from '../../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../../api/info'
import { queryClient } from '../../../../../api/client'
import { UserPlaylistsQueryKey } from '../../../../../api/queries/playlist/keys'
import { fetchPlaylistTracks } from '../../../../../api/queries/playlist/utils'
import {
	addManyToPlaylist,
	createPlaylist,
} from '../../../../../api/mutations/playlist/utils/playlists'
import ContextSheet from '../../../../Context'
import Root from '../../../../../screens'
import navigationRef from '../../../../../screens/navigation'
import useContextSheetStore, {
	closeContextSheet,
	openContextSheet,
} from '../../../../../stores/context'
import useAddToPlaylistSheetStore, {
	closeAddToPlaylistSheet,
} from '../../../../../stores/add-to-playlist'
import useJellifyStore from '../../../../../stores/auth'
import { getApi, getUser } from '../../../../../stores/auth/utils'
import { toast, type ToastOptions } from 'nitro-ui-toasts'
import i18n from '../../../../../i18n'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import { storage } from '../../../../../constants/storage'
import {
	hasPress,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../__tests__/support/press'
import {
	deleteLater,
	fixtureRequest,
	type FixtureUser,
} from '../../../../../__tests__/support/fixture-writes'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const label = (key: string): string => i18n.t(`context.${key}` as 'context.goTo')

const cachedPlaylistIds = () =>
	queryClient.getQueryData<BaseItemDto[]>(UserPlaylistsQueryKey(getUser()))?.map(({ Id }) => Id)

const trackIds = async (playlist: BaseItemDto) =>
	(await fetchPlaylistTracks(playlist.Id!)).map(({ Id }) => Id)

const routeName = () =>
	navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

async function renderSheet(withNavigator = false) {
	await render(
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					{withNavigator && <Root />}
					<ContextSheet />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

describe('Context sheet playlist rows against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const toasts: ToastOptions[] = []
	let show: ReturnType<typeof spyOn> | undefined
	let fixture: FixtureUser
	let tracks: BaseItemDto[] = []

	const scratchPlaylist = async (name: string, items: BaseItemDto[]): Promise<BaseItemDto> => {
		const id = await deleteLater(fixture, createPlaylist(name))
		await addManyToPlaylist(getApi(), getUser(), items, { Id: id })
		return { Id: id, Name: name, Type: BaseItemKind.Playlist, CanDelete: true }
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
		const { data: found } = await getLibraryApi(
			JellyfinInfo.createApi(SERVER, data.AccessToken!, AXIOS_INSTANCE),
		).getItems({
			userId: data.User!.Id!,
			includeItemTypes: ['Audio'],
			recursive: true,
			limit: 3,
		})
		tracks = found.Items!
	})

	beforeEach(() => {
		toasts.length = 0
		show = spyOn(toast, 'show').mockImplementation((options: ToastOptions) => {
			toasts.push(options)
			return 'toast-1'
		})
		recordPresses()
	})

	afterEach(() => {
		closeContextSheet()
		closeAddToPlaylistSheet()
		show?.mockRestore()
		show = undefined
		stopRecordingPresses()
	})

	afterAll(async () => {
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		queryClient.clear()
	})

	it('Remove from Playlist deletes the track on the server and closes the sheet', async () => {
		const playlist = await scratchPlaylist(`issue-49 remove ${Date.now()}`, tracks)
		const track = tracks[0]!
		await renderSheet()
		openContextSheet({ item: track, playlist })
		await waitFor(() => expect(hasPress(label('removeFromPlaylist'))).toBe(true))

		press(label('removeFromPlaylist'))

		await waitFor(() => expect(useContextSheetStore.getState().context).toBeUndefined())
		expect(await trackIds(playlist)).not.toContain(track.Id)
		expect(await trackIds(playlist)).toHaveLength(tracks.length - 1)
		expect(toasts).toHaveLength(0)
	})

	it('Remove from Playlist shows the error toast and keeps the sheet open on failure', async () => {
		const track = tracks[0]!
		const playlist = { Id: 'does-not-exist', Type: BaseItemKind.Playlist }
		await renderSheet()
		openContextSheet({ item: track, playlist })
		await waitFor(() => expect(hasPress(label('removeFromPlaylist'))).toBe(true))

		press(label('removeFromPlaylist'))

		await waitFor(() => expect(toasts).toHaveLength(1))
		expect(toasts[0]!.title).toBe('Failed to remove from playlist')
		expect(toasts[0]!.preset).toBe('error')
		expect(useContextSheetStore.getState().context?.item).toBe(track)
	})

	it('hides Remove from Playlist when the track is not opened from a playlist', async () => {
		await renderSheet()
		openContextSheet({ item: tracks[0]! })
		await waitFor(() => expect(hasPress(label('addToPlaylist'))).toBe(true))
		expect(hasPress(label('removeFromPlaylist'))).toBe(false)
	})

	it('Add to Playlist closes the sheet and opens the add to playlist sheet with the tracks', async () => {
		await renderSheet()
		openContextSheet({ item: tracks[1]! })
		await waitFor(() => expect(hasPress(label('addToPlaylist'))).toBe(true))

		press(label('addToPlaylist'))

		expect(useContextSheetStore.getState().context).toBeUndefined()
		expect(useAddToPlaylistSheetStore.getState().params).toEqual({
			tracks: [tracks[1]],
			source: undefined,
		})
	})

	it('Delete Playlist opens the confirmation, and confirming deletes the playlist', async () => {
		const playlist = await scratchPlaylist(`issue-49 delete ${Date.now()}`, [tracks[0]!])
		await renderSheet(true)
		await waitFor(() => expect(routeName()).toBe('HomeScreen'))
		openContextSheet({ item: playlist })
		await waitFor(() => expect(hasPress(label('deletePlaylist'))).toBe(true))
		expect(hasPress(label('removeFromPlaylist'))).toBe(false)

		press(label('deletePlaylist'))

		expect(useContextSheetStore.getState().context).toBeUndefined()
		await waitFor(() => expect(routeName()).toBe('DeletePlaylist'))
		await waitFor(() => expect(hasPress(i18n.t('common.delete'))).toBe(true))

		press(i18n.t('common.delete'))

		await waitFor(() => expect(routeName()).not.toBe('DeletePlaylist'))
		const deleted = await fixtureRequest(
			fixture,
			`/Users/${fixture.userId}/Items/${playlist.Id}`,
		)
		expect(deleted.status).toBe(404)
		expect(cachedPlaylistIds() ?? []).not.toContain(playlist.Id)
	})
})
