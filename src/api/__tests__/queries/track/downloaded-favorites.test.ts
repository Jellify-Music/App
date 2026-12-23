import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'
import type { JellifyUser } from '../../../../types/JellifyUser'
import type { LibrarySectionListData } from '../../../../components/Global/types'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

type Options = {
	queryFn: (ctx: { pageParam: number; signal?: AbortSignal }) => Promise<unknown[]>
	select: (data: { pages: unknown[][]; pageParams: number[] }) => unknown
}

let captured: Options | undefined
const mockDownloadedTracks = mock((): unknown[] => [])

const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useInfiniteQuery: (options: Options) => {
		captured = options
		return {}
	},
}))
mock.module('nitro-ui-player', () => ({
	useDownloadedTracks: () => ({ downloadedTracks: mockDownloadedTracks() }),
}))

mock.module('../../../queries/track/letter-index', () => ({
	useTracksStartPage: (selector: (state: { startPage: number }) => unknown) =>
		selector({ startPage: 0 }),
}))

const actualAuth = await import('../../../../stores/auth')
mock.module('../../../../stores/auth', () => ({
	...actualAuth,
	useJellifyLibrary: () => [{ musicLibraryId: 'library' }],
}))

const { default: useLibraryStore } = await import('../../../../stores/library')
mock.module('../../../../stores/library', () => ({
	default: Object.assign(
		(selector: (state: ReturnType<typeof useLibraryStore.getState>) => unknown) =>
			selector(useLibraryStore.getState()),
		useLibraryStore,
	),
}))

const user = { id: 'user' } as JellifyUser

const { default: useJellifyStore } = await import('../../../../stores/auth')
const { queryClient } = await import('../../../client')
const { default: useTracks } = await import('../../../queries/track')
const { default: UserDataQueryKey } = await import('../../../queries/user-data/keys')

afterAll(() => {
	mock.module('@tanstack/react-query', () => actualQuery)
	queryClient.clear()
})

const downloaded = (id: string, isFavorite: boolean) => ({
	originalTrack: {
		id,
		title: id,
		extraPayload: {
			item: JSON.stringify({
				Id: id,
				Name: id,
				UserData: { Key: id, IsFavorite: isFavorite },
			}),
		},
	},
})

const initialState = useLibraryStore.getState()

describe('downloaded tracks with the favorites filter', () => {
	const favoritesShown = async () => {
		useTracks(ItemSortBy.Name, SortOrder.Ascending, true, undefined)
		const page = await captured!.queryFn({ pageParam: 0 })
		const sections = captured!.select({ pages: [page], pageParams: [0] })

		return (sections as LibrarySectionListData[])
			.flatMap((section) => section.data)
			.map((track) => track.Id)
			.sort()
	}

	beforeEach(() => {
		queryClient.clear()
		useJellifyStore.setState({ user, library: { musicLibraryId: 'library' } })
		useLibraryStore.setState(initialState, true)
		useLibraryStore.getState().setTracksFilters({ isDownloaded: true, isFavorites: true })
		mockDownloadedTracks.mockReturnValue([
			downloaded('favorite', true),
			downloaded('plain', false),
			downloaded('unfavorited-since', true),
			downloaded('favorited-since', false),
		])
	})

	test('keeps downloaded favorites that were never rendered this session', async () => {
		expect(queryClient.getQueryCache().getAll()).toHaveLength(0)

		expect(await favoritesShown()).toEqual(['favorite', 'unfavorited-since'])
	})

	test('honours favorites toggled in the app since the download', async () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'unfavorited-since'), { IsFavorite: false })
		queryClient.setQueryData(UserDataQueryKey(user, 'favorited-since'), { IsFavorite: true })

		expect(await favoritesShown()).toEqual(['favorite', 'favorited-since'])
	})
})
