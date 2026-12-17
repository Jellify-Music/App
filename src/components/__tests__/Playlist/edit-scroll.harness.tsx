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
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { Platform } from 'nitro-ui-core'
import type { ListScrollEvent } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import jsxRuntime from 'react/jsx-runtime'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { PlaylistContext, usePlaylistContext } from '../../../providers/Playlist'
import ReorderableList from '../../Global/components/Lists/reorderable-list'
import type { RecycledListRef } from '../../Global/components/Lists/recycled-list'
import { deleteLater } from '../../../__tests__/support/fixture-writes'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const SCRATCH_NAME = 'Scratch 555 edit scroll'
const TRACK_COUNT = 30

type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>
type ListProps = {
	onScroll?: (event: ListScrollEvent) => void
	ref?: unknown
	ListHeaderComponent?: unknown
}

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }

let context: ReturnType<typeof usePlaylistContext> | undefined
let list: RecycledListRef | null = null
let offset: number | undefined
let listHeader: unknown

const setRef = (ref: unknown, value: RecycledListRef | null) => {
	if (typeof ref === 'function') ref(value)
	else if (ref) (ref as { current: unknown }).current = value
}

function observe(args: unknown[]) {
	const [type, props] = args as [unknown, Record<string, unknown> | undefined]
	if (type === PlaylistContext && props?.value)
		context = props.value as ReturnType<typeof usePlaylistContext>
	if (type !== ReorderableList || !props) return args
	const { onScroll, ref, ListHeaderComponent } = props as ListProps
	listHeader = ListHeaderComponent
	return [
		type,
		{
			...props,
			ref: (handle: RecycledListRef | null) => {
				list = handle
				setRef(ref, handle)
			},
			onScroll: (event: ListScrollEvent) => {
				offset = event.offset
				onScroll?.(event)
			},
		},
		...args.slice(2),
	]
}

function observeScreen() {
	for (const name of ['jsx', 'jsxs'] as const)
		runtime[name] = (...args: unknown[]) => originals[name](...observe(args))
}

function stopObserving() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	context = undefined
	list = null
	offset = undefined
	listHeader = undefined
}

describe('Playlist scroll position after leaving edit mode', () => {
	const previous = storage.getString('jellify-context-storage')
	let accessToken = ''
	let playlist: BaseItemDto

	const call = async (path: string, init: RequestInit = {}) =>
		fetch(`${SERVER}${path}`, {
			...init,
			headers: {
				Authorization: `MediaBrowser Token="${accessToken}"`,
				'Content-Type': 'application/json',
			},
		})

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	async function openPlaylist() {
		observeScreen()
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('Playlist', { playlist, canEdit: true }))
		await waitFor(() => expect(context?.playlistTracks).toHaveLength(TRACK_COUNT), {
			timeout: 15000,
		})
		await waitFor(() => expect(offset).toBe(0))
	}

	async function scrollTo(position: number) {
		await waitFor(() => {
			list!.scrollToOffset({ offset: position, animated: false })
			expect(offset).toBeCloseTo(position, -1)
		})
	}

	async function editAndLeave(leave: () => void) {
		context!.setEditing(true)
		await waitFor(() => expect(context!.editing).toBe(true))
		await new Promise((resolve) => setTimeout(resolve, 500))
		leave()
		await waitFor(() => expect(context!.editing).toBe(false), { timeout: 15000 })
		await new Promise((resolve) => setTimeout(resolve, 500))
	}

	const cancel = () => context!.onCancelEditing()

	const save = () =>
		context!.updatePlaylist({
			playlist,
			tracks: context!.playlistTracks,
			newName: context!.newName,
		})

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		const userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		queryClient.clear()

		const audio = (await (
			await call(
				`/Users/${userId}/Items?IncludeItemTypes=Audio&Recursive=true&Limit=${TRACK_COUNT}`,
			)
		).json()) as { Items: BaseItemDto[] }
		const id = await deleteLater(
			{ server: SERVER, userId, accessToken },
			call('/Playlists', {
				method: 'POST',
				body: JSON.stringify({
					Name: SCRATCH_NAME,
					Ids: audio.Items.map(({ Id }) => Id),
					UserId: userId,
					MediaType: 'Audio',
				}),
			})
				.then((response) => response.json() as Promise<{ Id: string }>)
				.then(({ Id }) => Id),
		)
		playlist = { Id: id, Name: SCRATCH_NAME, Type: 'Playlist' }
	})

	afterEach(() => {
		stopObserving()
		queryClient.clear()
	})

	afterAll(async () => {
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('returns to the top after cancelling from the top', async () => {
		await openPlaylist()
		await editAndLeave(cancel)
		await waitFor(() => expect(offset).toBe(0))
	}, 60000)

	it('returns to the top after saving from the top', async () => {
		await openPlaylist()
		await editAndLeave(save)
		await waitFor(() => expect(offset).toBe(0))
	}, 60000)

	it('keeps the offset scrolled to before editing after cancelling', async () => {
		await openPlaylist()
		await scrollTo(120)
		await editAndLeave(cancel)
		await waitFor(() => expect(offset).toBeCloseTo(120, -1))
	}, 60000)

	it('keeps the offset scrolled to before editing after saving', async () => {
		await openPlaylist()
		await scrollTo(120)
		await editAndLeave(save)
		await waitFor(() => expect(offset).toBeCloseTo(120, -1))
	}, 60000)

	it('keeps the header inside the list while editing', async () => {
		await openPlaylist()
		expect(listHeader).toBeDefined()
		context!.setEditing(true)
		await waitFor(() => expect(context!.editing).toBe(true))
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(listHeader).toBeDefined()
		await scrollTo(120)
		await editAndLeave(cancel)
	}, 60000)
})
