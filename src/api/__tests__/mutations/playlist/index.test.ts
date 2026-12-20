import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { InternalAxiosRequestConfig } from 'axios'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('../../../../services/auto/android-auto', () => ({
	refreshAndroidAutoLibrary: () => {},
}))
mock.module('../../../../services/auto/carplay', () => ({
	refreshCarPlayLibrary: () => {},
}))
type AlertButton = { text?: string; style?: string; onPress?: () => void }
const alert = mock(
	(_title: string, _message?: string, _buttons?: AlertButton[], _options?: unknown) => {},
)
mock.module('app-alert', () => ({ Alert: { alert } }))
mock.module('nitro-ui-navigation', () => ({ useNavigation: () => ({ goBack: () => {} }) }))
mock.module('@tanstack/react-query', () => {
	const actual = require('@tanstack/react-query')
	type Options = {
		mutationFn: (vars: unknown) => Promise<unknown>
		onSuccess?: (data: unknown, vars: unknown) => unknown
	}
	return {
		...actual,
		useMutation: (options: Options) => ({
			...options,
			mutateAsync: async (vars: unknown) => {
				const data = await options.mutationFn(vars)
				await options.onSuccess?.(data, vars)
				return data
			},
		}),
	}
})

const { getApi } = await import('../../../../stores/auth/utils')
const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { queryClient } = await import('../../../client')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { PlaylistTracksQueryKey, UserPlaylistsQueryKey } =
	await import('../../../queries/playlist/keys')
const hooks = await import('../../../mutations/playlist')
const { removeFromPlaylist, addManyToPlaylist } =
	await import('../../../mutations/playlist/utils/playlists')

type Request = { method?: string; url: string; params: URLSearchParams; data: unknown }
let requests: Request[] = []

AXIOS_INSTANCE.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	requests.push({
		method: config.method,
		url: url.pathname,
		params: url.searchParams,
		data: config.data,
	})
	const data = config.method === 'post' && url.pathname === '/Playlists' ? { Id: 'new-id' } : {}
	return { data, status: 200, statusText: 'OK', headers: {}, config }
}

const user = { id: 'u1', name: 'demo', accessToken: 't' }
const playlist: BaseItemDto = { Id: 'p1', Name: 'Mix' }
const tracks: BaseItemDto[] = [{ Id: 't1' }, { Id: 't2' }]

beforeEach(() => {
	requests = []
	queryClient.clear()
	useJellifyStore.setState({
		user,
		server: { url: 'https://a.b' },
	} as never)
})

type Hook = {
	mutationFn: (vars: unknown) => Promise<unknown>
	onSuccess: (...args: unknown[]) => Promise<void>
	onError: (error: Error) => void
	onSettled: unknown
}

const run = (hook: unknown, vars: unknown) => (hook as Hook).mutationFn(vars)

describe('playlist mutations', () => {
	it('creates a playlist with the audio media type', async () => {
		const id = await run(hooks.useAddPlaylist(), { name: 'New' })
		expect(id).toBe('new-id')
		expect(requests[0].method).toBe('post')
		expect(requests[0].url).toBe('/Playlists')
		expect(requests[0].params.get('userId')).toBe('u1')
		expect(requests[0].params.get('mediaType')).toBe('Audio')
		expect(JSON.parse(requests[0].data as string)).toEqual({
			Name: 'New',
			IsPublic: false,
			MediaType: 'Audio',
		})
	})

	it('adds the created playlist to the cache', async () => {
		queryClient.setQueryData(UserPlaylistsQueryKey(user as never), [])
		const hook = hooks.useAddPlaylist() as unknown as Hook
		await hook.onSuccess('new-id', { name: 'New' })
		const cached = queryClient.getQueryData<BaseItemDto[]>(UserPlaylistsQueryKey(user as never))
		expect(cached?.map((p) => p.Id)).toEqual(['new-id'])
	})

	it('deletes a playlist item', async () => {
		await run(hooks.useDeletePlaylist(), playlist)
		expect(requests[0].method).toBe('delete')
		expect(requests[0].url).toBe('/Items/p1')
	})

	it('confirms deleting a playlist in a cancelable system alert', () => {
		alert.mockClear()
		hooks.useConfirmDeletePlaylist()(playlist)
		const [title, , buttons, options] = alert.mock.calls[0]!
		expect(title).toBe('Delete playlist Mix?')
		expect(buttons!.map(({ text, style }) => ({ text, style }))).toEqual([
			{ text: 'Cancel', style: 'cancel' },
			{ text: 'Delete', style: 'destructive' },
		])
		expect(options).toEqual({ cancelable: true })
	})

	it('deletes the playlist and calls onDelete only once confirmed', async () => {
		alert.mockClear()
		const onDelete = mock(() => {})
		hooks.useConfirmDeletePlaylist()(playlist, onDelete)
		const buttons = alert.mock.calls[0]![2]!
		buttons[0]!.onPress?.()
		expect(requests).toEqual([])
		expect(onDelete).not.toHaveBeenCalled()

		buttons[1]!.onPress!()
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(requests.map(({ method, url }) => [method, url])).toEqual([['delete', '/Items/p1']])
		expect(onDelete).toHaveBeenCalledTimes(1)
	})

	it('updates name and track ids', async () => {
		await run(hooks.useUpdatePlaylist({}), { playlist, tracks, newName: 'Renamed' })
		expect(requests[0].method).toBe('post')
		expect(requests[0].url).toBe('/Playlists/p1')
		expect(JSON.parse(requests[0].data as string)).toEqual({
			Name: 'Renamed',
			Ids: ['t1', 't2'],
		})
	})

	it('calls the update error and settled handlers', () => {
		const onError = mock(() => {})
		const onSettled = mock(() => {})
		const hook = hooks.useUpdatePlaylist({ onError, onSettled }) as unknown as Hook
		hook.onError(new Error('x'))
		expect(onError).toHaveBeenCalledTimes(1)
		expect(hook.onSettled).toBe(onSettled)
	})

	it('adds tracks with ids and user id', async () => {
		await run(hooks.useAddToPlaylist(playlist), { playlist, tracks })
		expect(requests[0].method).toBe('post')
		expect(requests[0].url).toBe('/Playlists/p1/Items')
		expect(requests[0].params.getAll('ids')).toEqual(['t1', 't2'])
		expect(requests[0].params.get('userId')).toBe('u1')
	})

	it('skips the request when no track has an id', async () => {
		await addManyToPlaylist(getApi(), user as never, [{}], playlist)
		expect(requests).toHaveLength(0)
	})

	it('rejects without an api or user', async () => {
		await expect(addManyToPlaylist(undefined, user as never, tracks, playlist)).rejects.toThrow(
			'No API client available',
		)
		await expect(addManyToPlaylist(getApi(), undefined, tracks, playlist)).rejects.toThrow(
			'No user available',
		)
	})

	it('removes tracks by item id', async () => {
		await run(hooks.useRemoveFromPlaylist(playlist), { playlist, tracks })
		expect(requests[0].method).toBe('delete')
		expect(requests[0].url).toBe('/Playlists/p1/Items')
		expect(requests[0].params.getAll('entryIds')).toEqual(['t1', 't2'])
	})

	it('rejects removal without an api', async () => {
		useJellifyStore.setState({ server: undefined } as never)
		await expect(removeFromPlaylist(tracks, playlist)).rejects.toThrow()
	})

	it('appends and removes tracks in the cache on success', async () => {
		const key = PlaylistTracksQueryKey(playlist)
		queryClient.setQueryData(key, [{ Id: 't0' }])
		await (hooks.useAddToPlaylist(playlist) as unknown as Hook).onSuccess(undefined, { tracks })
		expect(queryClient.getQueryData<BaseItemDto[]>(key)?.map((t) => t.Id)).toEqual([
			't0',
			't1',
			't2',
		])
		await (hooks.useRemoveFromPlaylist(playlist) as unknown as Hook).onSuccess(undefined, {
			tracks,
		})
		expect(queryClient.getQueryData<BaseItemDto[]>(key)?.map((t) => t.Id)).toEqual(['t0'])
	})
})
