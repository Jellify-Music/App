import { QueryClientProvider } from '@tanstack/react-query'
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
import { flattenMenu, View } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { queryClient } from '../../../api/client'
import { AlbumDiscsQueryKey } from '../../../api/queries/album/keys'
import useAddToPlaylistSheetStore, {
	closeAddToPlaylistSheet,
} from '../../../stores/add-to-playlist'
import useJellifyStore from '../../../stores/auth'
import { useItemMenu } from '../../Context/item-menu'

const artist: BaseItemDto = { Id: 'artist', Type: BaseItemKind.MusicArtist, Name: 'Artist' }
const track: BaseItemDto = {
	Id: 'track',
	Type: BaseItemKind.Audio,
	Name: 'Track',
	AlbumId: 'album',
	Album: 'Album',
	ArtistItems: [artist],
}
const album: BaseItemDto = {
	Id: 'album',
	Type: BaseItemKind.MusicAlbum,
	Name: 'Album',
	ArtistItems: [artist],
}
const playlist: BaseItemDto = { Id: 'playlist', Type: BaseItemKind.Playlist, Name: 'Playlist' }

type Options = Partial<Parameters<typeof useItemMenu>[0]>

async function menuOf(item: BaseItemDto, options: Options = {}) {
	let menu: ReturnType<typeof useItemMenu> | undefined
	function Probe() {
		menu = useItemMenu({ item, isFavorite: false, isDownloaded: false, ...options })
		return <View />
	}
	await render(
		<QueryClientProvider client={queryClient}>
			<Probe />
		</QueryClientProvider>,
	)
	const { elements, handlers } = flattenMenu(menu!)
	const titles = elements.map(({ title }) => title).filter(Boolean)
	const select = (title: string) =>
		handlers.get(elements.findIndex((element) => element.title === title))?.()
	return { titles, select }
}

describe('useItemMenu', () => {
	beforeEach(() => {
		useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	})

	afterEach(async () => {
		await cleanup()
		queryClient.clear()
		closeAddToPlaylistSheet()
		useJellifyStore.getState().setUser(undefined)
	})

	const queue = ['Play Next', 'Play Later']
	const cases: [string, BaseItemDto, Options, string[]][] = [
		[
			'a track in a playlist',
			track,
			{ playlist },
			[
				'Add to favorites',
				...queue,
				'Add to Playlist',
				'Remove from Playlist',
				'Download',
				'Go to Mix',
				'Go to Album',
				'Go to Artist',
			],
		],
		[
			'a downloaded favorite',
			track,
			{ isFavorite: true, isDownloaded: true },
			[
				'Remove from favorites',
				...queue,
				'Add to Playlist',
				'Remove Download',
				'Go to Mix',
				'Go to Album',
				'Go to Artist',
			],
		],
		[
			'an album',
			album,
			{},
			[
				'Add to favorites',
				...queue,
				'Add to Playlist',
				'Download',
				'Go to Mix',
				'Go to Album',
				'Go to Artist',
			],
		],
		['an artist', artist, {}, ['Add to favorites', 'Go to Mix', 'Go to Artist']],
		['a playlist', playlist, {}, ['Add to favorites', ...queue, 'Download']],
		[
			'a playlist the user can delete',
			{ ...playlist, CanDelete: true },
			{},
			['Add to favorites', ...queue, 'Download', 'Delete Playlist'],
		],
	]
	for (const [name, item, options, titles] of cases) {
		it(`lists the actions for ${name}`, async () => {
			expect((await menuOf(item, options)).titles).toEqual(titles)
		})
	}

	it("loads an album's tracks when an action needs them", async () => {
		queryClient.setQueryData(AlbumDiscsQueryKey(album), [{ title: '1', data: [track] }])
		const { select } = await menuOf(album)
		select('Add to Playlist')
		await waitFor(() =>
			expect(useAddToPlaylistSheetStore.getState().params).toEqual({
				tracks: [track],
				source: album,
			}),
		)
	})
})
