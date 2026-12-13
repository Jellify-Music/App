import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { fetchSearchResults } = await import('../../../queries/search/utils')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let signals: (AbortSignal | undefined)[] = []
let response: unknown = { Items: [] }

AXIOS_INSTANCE.defaults.adapter = async (config) => {
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	requests.push({ url: url.pathname, params: url.searchParams })
	signals.push(config.signal as AbortSignal | undefined)
	return { data: response, status: 200, statusText: 'OK', headers: {}, config }
}

const user = { id: 'user', name: 'n', accessToken: 'tok' }

beforeEach(() => {
	requests = []
	signals = []
	response = { Items: [] }
	useJellifyStore.setState({
		server: { url: 'https://a.b', address: 'a.b' },
		user,
	})
})

describe('fetchSearchResults', () => {
	it('searches every library, limited to music items', async () => {
		response = { Items: [{ Id: 'track' }] }

		await expect(fetchSearchResults(undefined, 'abba')).resolves.toEqual([{ Id: 'track' }])

		const [{ url, params }] = requests
		expect(url).toBe('/Items')
		expect(params.get('parentId')).toBeNull()
		expect(params.get('searchTerm')).toBe('abba')
		expect(params.getAll('includeItemTypes')).toEqual([
			'MusicArtist',
			'Audio',
			'MusicAlbum',
			'Playlist',
		])
	})

	it('requests up to 50 items, folders first, with user data', async () => {
		await fetchSearchResults('music-a', 'abba')

		const { params } = requests[0]
		expect(params.get('parentId')).toBe('music-a')
		expect(params.get('userId')).toBe('user')
		expect(params.get('recursive')).toBe('true')
		expect(params.get('limit')).toBe('50')
		expect(params.get('sortBy')).toBe('IsFolder')
		expect(params.get('sortOrder')).toBe('Descending')
		expect(params.get('enableUserData')).toBe('true')
	})

	it('trims the search term', async () => {
		await fetchSearchResults(undefined, '  bowie ')

		expect(requests[0].params.get('searchTerm')).toBe('bowie')
	})

	it('resolves an empty array when the response has no items', async () => {
		response = {}

		await expect(fetchSearchResults(undefined, 'abba')).resolves.toEqual([])
	})

	it('hands the abort signal to the request so a stale search can be cancelled', async () => {
		const controller = new AbortController()

		await fetchSearchResults(undefined, 'abba', controller.signal)

		expect(signals[0]).toBe(controller.signal)
	})

	it('rejects when the user is not set', async () => {
		useJellifyStore.setState({ user: undefined })

		await expect(fetchSearchResults(undefined, 'abba')).rejects.toBe('User has not been set')
	})
})
