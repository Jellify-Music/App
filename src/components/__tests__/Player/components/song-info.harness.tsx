import { QueryClientProvider } from '@tanstack/react-query'
import type { TrackItem } from 'nitro-ui-player'
import {
	afterEach,
	beforeEach,
	cleanup,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import SongInfo from '../../../Player/components/song-info'
import { queryClient } from '../../../../api/client'
import { AlbumQueryKey } from '../../../../api/queries/album/keys'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import usePlayerStore from '../../../../stores/player'
import useContextSheetStore, { closeContextSheet } from '../../../../stores/context'
import useJellifyStore from '../../../../stores/auth'
import navigationRef from '../../../../screens/navigation'
import i18n from '../../../../i18n'
import { resolveGlyph } from '../../../../theme/icon-glyph'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import {
	hasPress,
	hasText,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'

const album = { Id: 'album', Name: 'Album' }
const artist = { Id: 'artist-1', Name: 'Artist' }
const other = { Id: 'artist-2', Name: 'Other' }

function trackWith(item: object, fields: Partial<TrackItem> = {}) {
	return {
		id: 't1',
		title: 'Title',
		artist: 'Artist',
		album: 'Album',
		duration: 200,
		url: 'https://jellyfin.jellify.app/Audio/t1/stream',
		artwork: '',
		extraPayload: {
			item: JSON.stringify({ Id: 't1', Name: 'Title', ...item }),
			sessionId: 's',
			mediaSourceInfo: '{}',
		},
		...fields,
	} as unknown as TrackItem
}

const dispatched: unknown[] = []
const originalDispatch = navigationRef.dispatch

async function renderSongInfo(track: TrackItem) {
	usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
	await render(
		<ThemeProvider>
			<QueryClientProvider client={queryClient}>
				<View layout={{ width: 400, height: 200 }}>
					<SongInfo />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
}

beforeEach(() => {
	dispatched.length = 0
	navigationRef.dispatch = ((action: unknown) => {
		dispatched.push(action)
	}) as typeof navigationRef.dispatch
	useJellifyStore.getState().setServer({
		url: 'https://jellyfin.jellify.app',
		address: 'jellyfin.jellify.app',
		publicSystemInfo: {},
	})
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	queryClient.setQueryData(AlbumQueryKey(album), album)
	usePlayerStore.getState().setPlayerOpen(true)
	usePlayerStore.getState().setMultipleArtists(undefined)
	closeContextSheet()
	recordPresses()
})

afterEach(async () => {
	await cleanup()
	navigationRef.dispatch = originalDispatch
	useJellifyStore.setState({ server: undefined, user: undefined })
	queryClient.clear()
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	usePlayerStore.getState().setMultipleArtists(undefined)
	closeContextSheet()
	stopRecordingPresses()
})

describe('Player song info', () => {
	it('shows the title and artist', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Title')).toBe(true))
		expect(hasPress('Artist')).toBe(true)
	})

	it('falls back to the placeholders', async () => {
		await renderSongInfo(
			trackWith({}, { title: undefined, artist: undefined } as Partial<TrackItem>),
		)
		await waitFor(() => expect(hasPress(i18n.t('placeholders.untitledTrack'))).toBe(true))
		expect(hasPress(i18n.t('placeholders.unknownArtist'))).toBe(true)
	})

	it('opens the album from the title and closes the player', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Title')).toBe(true))
		press('Title')
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		expect(dispatched).toEqual([
			expect.objectContaining({
				type: 'PUSH',
				payload: { name: 'Album', params: { album } },
			}),
		])
	})

	it('does nothing from the title without album data', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'missing', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Title')).toBe(true))
		press('Title')
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		expect(dispatched).toEqual([])
	})

	it('opens the artist for a single artist', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		press('Artist')
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		expect(dispatched).toEqual([
			expect.objectContaining({
				type: 'PUSH',
				payload: { name: 'Artist', params: { artist } },
			}),
		])
	})

	it('opens the multiple artists sheet for several artists', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album', ArtistItems: [artist, other] }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		press('Artist')
		expect(usePlayerStore.getState().multipleArtists).toEqual([artist, other])
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		expect(dispatched).toEqual([])
	})

	it('does nothing from the artist without artist items', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album' }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		press('Artist')
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		expect(dispatched).toEqual([])
	})

	it('opens the context sheet from the more button', async () => {
		await renderSongInfo(trackWith({ AlbumId: 'album', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		press('', 0)
		expect(useContextSheetStore.getState().context?.item.Id).toBe('t1')
	})

	it('renders the explicit badge only for adult ratings', async () => {
		await renderSongInfo(trackWith({ OfficialRating: 'TV-MA', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		expect(hasText(resolveGlyph('alpha-e-box-outline'))).toBe(true)
	})

	it('renders no explicit badge for other ratings', async () => {
		await renderSongInfo(trackWith({ OfficialRating: 'PG', ArtistItems: [artist] }))
		await waitFor(() => expect(hasPress('Artist')).toBe(true))
		expect(hasText(resolveGlyph('alpha-e-box-outline'))).toBe(false)
	})
})
