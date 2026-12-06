import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
import type { TextInputRef } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import jsxRuntime from 'react/jsx-runtime'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { DisplayProvider } from '../../../providers/Display/display-provider'
import useJellifyStore from '../../../stores/auth'
import { QueryKeys } from '../../../enums/query-keys'
import { ALL_MUSIC_LIBRARIES } from '../../../api/queries/libraries/keys'
import { Haptics } from '../../../configs/haptics.config'
import {
	hasText,
	hasTestID,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const artist: BaseItemDto = { Id: 'artist-1', Name: 'Bowie Artist', Type: BaseItemKind.MusicArtist }
const album: BaseItemDto = {
	Id: 'album-1',
	Name: 'Bowie Album',
	Type: BaseItemKind.MusicAlbum,
	AlbumArtist: 'Bowie Artist',
}
const song: BaseItemDto = {
	Id: 'song-1',
	Name: 'Bowie Song',
	Type: BaseItemKind.Audio,
	Artists: ['Bowie Artist'],
}

type TextChange = { text: string }
type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>
type InputProps = {
	testID?: string
	onTextChanged?: (change: TextChange) => void
	ref?: (node: TextInputRef | null) => void
}

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }

let typeText: (text: string) => void = () => {}
let input: TextInputRef | null = null

function watchInput() {
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as InputProps | undefined
			if (props?.testID === 'search-input' && props.onTextChanged) {
				const onTextChanged = props.onTextChanged
				typeText = (text) => onTextChanged({ text })
				const attach = props.ref
				args[1] = {
					...props,
					ref: (node: TextInputRef | null) => {
						input = node
						attach?.(node)
					},
				}
			}
			return next(...args)
		}
	}
}

const currentRouteName = () =>
	navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

const originalInfo = Haptics.info
let hapticCalls = 0

async function renderSearch(client: QueryClient) {
	useJellifyStore.getState().setUser(user)
	input = null
	hapticCalls = 0
	Haptics.info = (() => {
		hapticCalls += 1
	}) as typeof Haptics.info
	recordPresses()
	watchInput()
	await render(
		<QueryClientProvider client={client}>
			<DisplayProvider>
				<Root />
			</DisplayProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SearchTab'))
	await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
	await waitFor(() => expect(hasTestID('search-input')).toBe(true))
}

const seed = (client: QueryClient, searchString: string, items: BaseItemDto[]) =>
	client.setQueryData([QueryKeys.Search, ALL_MUSIC_LIBRARIES, searchString], items)

afterEach(() => {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	Haptics.info = originalInfo
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('Search', () => {
	const previousAdapter = AXIOS_INSTANCE.defaults.adapter

	beforeAll(() => {
		AXIOS_INSTANCE.defaults.adapter = async (config) => ({
			data: { Items: [] },
			status: 200,
			statusText: 'OK',
			headers: {},
			config,
		})
	})

	afterAll(() => {
		AXIOS_INSTANCE.defaults.adapter = previousAdapter
	})

	it('shows no results state until the debounced search string settles', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [artist, album, song])
		await renderSearch(client)
		expect(hasText('Bowie Album')).toBe(false)

		typeText('b')
		typeText('bo')
		typeText('bowie')
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(hasText('Bowie Album')).toBe(false)

		await waitFor(() => expect(hasText('Bowie Album')).toBe(true), { timeout: 3000 })
	})

	it('groups artists into the header row and the rest into the list', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [album, artist, song])
		await renderSearch(client)
		typeText('bowie')

		await waitFor(() => expect(hasTestID('artist-search-results')).toBe(true), {
			timeout: 3000,
		})
		expect(hasTestID('artist-search-result-0')).toBe(true)
		expect(hasTestID('artist-search-result-1')).toBe(false)
		expect(hasText('Results')).toBe(true)
		expect(hasText('Bowie Album')).toBe(true)
		expect(hasText('Bowie Song')).toBe(true)
	})

	it('shows the no results message', async () => {
		const client = new QueryClient()
		seed(client, 'zzz', [])
		await renderSearch(client)
		typeText('zzz')

		await waitFor(() => expect(hasText('No Results')).toBe(true), { timeout: 3000 })
		expect(hasText('No results found for "zzz". Try a different search term.')).toBe(true)
		expect(hasTestID('artist-search-results')).toBe(false)
	})

	it('opens the artist screen when an artist result is pressed', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [artist, album])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => expect(hasTestID('artist-search-result-0')).toBe(true), {
			timeout: 3000,
		})

		pressTestID('artist-search-result-0')

		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
	})

	it('opens the album screen when an album row is pressed', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [album])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => expect(hasTestID('item-row-album-1')).toBe(true), { timeout: 3000 })

		pressTestID('item-row-album-1')

		await waitFor(() => expect(currentRouteName()).toBe('Album'))
	})

	it('focuses the input with a haptic when the search tab is pressed again on the root', async () => {
		const client = new QueryClient()
		await renderSearch(client)
		await waitFor(() => expect(input).not.toBeNull())
		expect(input!.isFocused).toBe(false)

		pressTestID('search-tab-button')

		await waitFor(() => expect(input!.isFocused).toBe(true))
		expect(hapticCalls).toBe(1)
	})

	it('does not focus the input when a pushed screen is on top', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [artist])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => expect(hasTestID('artist-search-result-0')).toBe(true), {
			timeout: 3000,
		})
		pressTestID('artist-search-result-0')
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))

		pressTestID('search-tab-button')

		await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
		expect(input!.isFocused).toBe(false)
		expect(hapticCalls).toBe(0)
	})
})
