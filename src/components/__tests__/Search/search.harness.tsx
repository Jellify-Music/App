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
import { Platform } from 'nitro-ui-core'
import type { TextInputRef, ViewRef } from 'nitro-ui-renderer'
import type { HeaderSearchBarOptions, SearchBarCommands } from 'nitro-ui-navigation'
import type { RefObject } from 'react'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import jsxRuntime from 'react/jsx-runtime'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { DisplayProvider } from '../../../providers/Display/display-provider'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import useJellifyStore from '../../../stores/auth'
import { useAppSettingsStore } from '../../../stores/settings/app'
import { QueryKeys } from '../../../enums/query-keys'
import { SuggestionQueryKeys } from '../../../api/queries/suggestions/keys'
import { ALL_MUSIC_LIBRARIES } from '../../../api/queries/libraries/keys'
import { Haptics } from '../../../configs/haptics.config'
import i18n from '../../../i18n'
import Spinner from '../../Global/components/spinner'
import Track from '../../Global/components/Track'
import ItemCard from '../../Global/components/Card'
import HorizontalCardList from '../../Global/components/horizontal-list'
import { itemCardHeight } from '../../Global/components/Card/height'
import {
	hasText,
	hasTestID,
	pressTestID,
	recognizerOfTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import { device, displayScale } from '../../../__tests__/support/row-height'
import { labelWithText } from '../../../__tests__/support/labels'
import { usesNativeSearchField } from '../../Search/native-search-field'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const itWithInput = usesNativeSearchField ? it.skip : it

const UPSTREAM_NO_RESULTS: Record<
	string,
	Record<string, { x: number; width: number; bottomBelowTitle: number }>
> = {
	'ios@3': {
		zzz: { x: 100, width: 1006, bottomBelowTitle: 185 },
		Brokenqqzz: { x: 54, width: 1098, bottomBelowTitle: 251 },
	},
}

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
	headerSearchBarOptions?: HeaderSearchBarOptions
}

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }

let typeText: (text: string) => void = () => {}
let input: TextInputRef | null = null
let searchBarOptions: HeaderSearchBarOptions | undefined

function watchInput() {
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as InputProps | undefined
			const options = props?.headerSearchBarOptions
			if (options?.testID === 'search-input') {
				searchBarOptions = options
				typeText = (text) => options.onChangeText?.(text)
			}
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

type ElementProps = {
	queue?: string
	track?: BaseItemDto
	tracklist?: BaseItemDto[]
	index?: number
	item?: BaseItemDto
	onPress?: () => void
	color?: string
	accessibilityLabel?: string
	children?: unknown
}

let primarySpinners = 0
let suggestedTrack: ElementProps | undefined
let suggestedArtistCard: ElementProps | undefined
let suggestedArtistsRow: BaseItemDto[] | undefined
let suggestedArtistsView: ViewRef | null = null

const elementType = (node: unknown) => (node as { type?: unknown } | null)?.type

function watchElements() {
	primarySpinners = 0
	suggestedTrack = undefined
	suggestedArtistCard = undefined
	suggestedArtistsRow = undefined
	suggestedArtistsView = null
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as ElementProps | undefined
			if (args[0] === Spinner && props?.color === 'primary') primarySpinners += 1
			if (args[0] === Track && props?.queue === 'Suggestions') suggestedTrack = props
			if (args[0] === ItemCard && props?.item?.Id === artist.Id) suggestedArtistCard = props
			if (props?.accessibilityLabel === 'Suggested artists') {
				const row = [props.children]
					.flat()
					.find((child) => elementType(child) === HorizontalCardList)
				suggestedArtistsRow = (row as { props: { data: BaseItemDto[] } } | undefined)?.props
					.data
				const ref = (view: ViewRef | null) => {
					if (view) suggestedArtistsView = view
				}
				return next(args[0], { ...props, ref }, ...args.slice(2))
			}
			return next(...args)
		}
	}
}

const placeholderShown = () => hasText(i18n.t('common.noItems'))

const originalInfo = Haptics.info
let hapticCalls = 0

async function renderSearch(client: QueryClient) {
	useJellifyStore.getState().setUser(user)
	input = null
	searchBarOptions = undefined
	hapticCalls = 0
	Haptics.info = (() => {
		hapticCalls += 1
	}) as typeof Haptics.info
	recordPresses()
	watchInput()
	watchElements()
	await render(
		<QueryClientProvider client={client}>
			<ThemeProvider>
				<DisplayProvider>
					<Root />
				</DisplayProvider>
			</ThemeProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SearchTab'))
	await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
	await waitFor(() =>
		expect(
			usesNativeSearchField ? searchBarOptions !== undefined : hasTestID('search-input'),
		).toBe(true),
	)
}

/** On iOS 26 and later the search tab focuses its field, and a tap with the keyboard up only closes it. */
const closeSearchKeyboard = () =>
	(searchBarOptions?.ref as RefObject<SearchBarCommands | null> | undefined)?.current?.blur()

const seed = (client: QueryClient, searchString: string, items: BaseItemDto[]) =>
	client.setQueryData([QueryKeys.Search, ALL_MUSIC_LIBRARIES, searchString], items)

const seedSuggestions = (client: QueryClient, items: BaseItemDto[]) =>
	client.setQueryData([SuggestionQueryKeys.SearchSuggestions, ALL_MUSIC_LIBRARIES], items)

const suggestionsClient = () =>
	new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })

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
		await new Promise((resolve) => setTimeout(resolve, 50))
		expect(hasText('Bowie Album')).toBe(false)

		await waitFor(() => expect(hasText('Bowie Album')).toBe(true), { timeout: 3000 })
	})

	it('groups artists into the header row and the rest into the list', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [album, artist, song])
		await renderSearch(client)
		typeText('bowie')

		await waitFor(
			() => {
				expect(hasTestID('artist-search-results')).toBe(true)
				expect(hasText('Bowie Album')).toBe(true)
				expect(hasText('Bowie Song')).toBe(true)
			},
			{ timeout: 3000 },
		)
		expect(hasTestID('artist-search-result-0')).toBe(true)
		expect(hasTestID('artist-search-result-1')).toBe(false)
		expect(hasText('Results')).toBe(true)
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

	for (const [query, upstream] of Object.entries(UPSTREAM_NO_RESULTS[device] ?? {})) {
		it(`lays the no results message for "${query}" out in upstream's pixels`, async () => {
			// Upstream's pixels are Figtree's; the app's default family is Allo.
			useAppSettingsStore.getState().setFontFamily('figtree')
			try {
				const client = new QueryClient()
				seed(client, query, [])
				await renderSearch(client)
				typeText(query)

				const message = `No results found for "${query}". Try a different search term.`
				await waitFor(() => expect(labelWithText(message)).toBeTruthy(), { timeout: 3000 })
				await waitFor(() => {
					const frame = labelWithText(message)!.getFrameInWindow()
					const title = labelWithText('No Results')!.getFrameInWindow()
					expect({
						x: Math.round(frame.x * displayScale),
						width: Math.round(frame.width * displayScale),
						bottomBelowTitle: Math.round(
							(frame.y + frame.height - title.y) * displayScale,
						),
					}).toEqual(upstream)
				})
			} finally {
				useAppSettingsStore.getState().setFontFamily('allo')
			}
		})
	}

	it('opens the artist screen when an artist result is pressed', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [artist, album])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => recognizerOfTestID('artist-search-result-0'), { timeout: 3000 })
		closeSearchKeyboard()

		pressTestID('artist-search-result-0')

		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
	})

	it('opens the album screen when an album row is pressed', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [album])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => expect(hasTestID('item-row-album-1')).toBe(true), { timeout: 3000 })
		closeSearchKeyboard()

		pressTestID('item-row-album-1')

		await waitFor(() => expect(currentRouteName()).toBe('Album'))
	})

	it('puts the search field in the tab bar on iOS 26 and later', async () => {
		const client = new QueryClient()
		await renderSearch(client)

		expect(hasTestID('search-input')).toBe(!usesNativeSearchField)
		expect(searchBarOptions !== undefined).toBe(usesNativeSearchField)
		if (searchBarOptions === undefined) return
		expect(searchBarOptions.placeholder).toBe('Search')
	})

	itWithInput(
		'focuses the input with a haptic when the search tab is pressed again on the root',
		async () => {
			const client = new QueryClient()
			await renderSearch(client)
			await waitFor(() => expect(input).not.toBeNull())
			expect(input!.isFocused).toBe(false)

			pressTestID('search-tab-button')

			await waitFor(() => expect(input!.isFocused).toBe(true))
			expect(hapticCalls).toBe(1)
		},
	)

	itWithInput('does not focus the input when a pushed screen is on top', async () => {
		const client = new QueryClient()
		seed(client, 'bowie', [artist])
		await renderSearch(client)
		typeText('bowie')
		await waitFor(() => recognizerOfTestID('artist-search-result-0'), { timeout: 3000 })
		pressTestID('artist-search-result-0')
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))

		pressTestID('search-tab-button')

		await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
		expect(input!.isFocused).toBe(false)
		expect(hapticCalls).toBe(0)
	})

	it('shows the suggestions view with an empty input', async () => {
		const client = suggestionsClient()
		seedSuggestions(client, [album, artist, song])
		await renderSearch(client)

		await waitFor(() => expect(hasText('Suggestions')).toBe(true))
		expect(hasText('Bowie Album')).toBe(true)
		expect(hasText('Bowie Song')).toBe(true)
		expect(hasText('Results')).toBe(false)
		expect(suggestedArtistsRow).toEqual([artist])
		expect(placeholderShown()).toBe(false)
	})

	it('renders the suggested artists row even when no artist was suggested', async () => {
		const client = suggestionsClient()
		seedSuggestions(client, [album])
		await renderSearch(client)

		await waitFor(() => expect(hasText('Suggestions')).toBe(true))
		expect(suggestedArtistsRow).toEqual([])
		expect(hasText('Bowie Album')).toBe(true)
	})

	it('sizes the suggested artists row to its size 8 cards', async () => {
		const empty = suggestionsClient()
		seedSuggestions(empty, [album])
		await renderSearch(empty)
		await waitFor(() => expect(suggestedArtistsView?.getFrame().height ?? 0).toBeGreaterThan(0))
		const titleOnly = suggestedArtistsView!.getFrame().height

		const client = suggestionsClient()
		seedSuggestions(client, [artist, album])
		await renderSearch(client)
		await waitFor(() => expect(suggestedArtistCard).toBeDefined())
		const row = itemCardHeight({ size: 84, caption: 'Bowie' })
		await waitFor(() =>
			expect(
				Math.abs(suggestedArtistsView!.getFrame().height - titleOnly - row) * displayScale,
			).toBeLessThan(Platform.OS === 'ios' ? 0.01 : 1.01),
		)
	})

	it('pushes the artist screen when a suggested artist is pressed', async () => {
		const client = suggestionsClient()
		seedSuggestions(client, [artist, album])
		await renderSearch(client)
		await waitFor(() => expect(suggestedArtistCard).toBeDefined())

		suggestedArtistCard!.onPress!()

		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
	})

	it('renders suggested audio as a track in the Suggestions queue', async () => {
		const client = suggestionsClient()
		seedSuggestions(client, [song])
		await renderSearch(client)

		await waitFor(() => expect(suggestedTrack).toBeDefined())
		expect(suggestedTrack!.track).toEqual(song)
		expect(suggestedTrack!.index).toBe(0)
		expect(suggestedTrack!.tracklist).toEqual([song])
	})

	it('shows the placeholder and a spinner while the suggestions are pending', async () => {
		const adapter = AXIOS_INSTANCE.defaults.adapter
		AXIOS_INSTANCE.defaults.adapter = () => new Promise(() => {})
		try {
			await renderSearch(suggestionsClient())
			await waitFor(() => expect(primarySpinners).toBeGreaterThan(0))
			expect(placeholderShown()).toBe(true)
			expect(hasText('Suggestions')).toBe(true)
		} finally {
			AXIOS_INSTANCE.defaults.adapter = adapter
		}
	})
})
