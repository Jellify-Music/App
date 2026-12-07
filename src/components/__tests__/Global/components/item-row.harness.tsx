import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
import { Platform } from 'nitro-ui-core'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import ItemRow from '../../../Global/components/item-row'
import navigationRef from '../../../../screens/navigation'
import useContextSheetStore, { closeContextSheet } from '../../../../stores/context'
import {
	holdNested,
	pressNested,
	recognizerOfIcon,
	recognizerOfTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import { displayScale, upstreamRowPixels } from '../../../../__tests__/support/row-height'

const items: Record<string, BaseItemDto> = {
	artist: {
		Id: 'artist-1',
		Name: 'Artist',
		Type: BaseItemKind.MusicArtist,
		Genres: ['Rock', 'Pop'],
	},
	album: {
		Id: 'album-1',
		Name: 'Album',
		Type: BaseItemKind.MusicAlbum,
		AlbumArtist: 'Artist',
		ProductionYear: 2020,
		RunTimeTicks: 2_450_000_000,
	},
	playlist: {
		Id: 'playlist-1',
		Name: 'Playlist',
		Type: BaseItemKind.Playlist,
		SongCount: 12,
		Genres: ['Jazz'],
	},
	track: {
		Id: 'track-1',
		Name: 'Song',
		Type: BaseItemKind.Audio,
		AlbumArtist: 'Artist',
		RunTimeTicks: 2_450_000_000,
		UserData: { Key: 'track-1', IsFavorite: true },
	},
}

async function frameOf(item: BaseItemDto, props: Partial<Parameters<typeof ItemRow>[0]> = {}) {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 360, flexDirection: 'row' }}>
					<ItemRow item={item} {...props} />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!.getFrame()
}

describe('ItemRow', () => {
	afterEach(async () => {
		await cleanup()
		useJellifyStore.getState().setUser(undefined)
	})

	for (const [name, item] of Object.entries(items)) {
		it(`renders the ${name} row at full width, as tall as its artwork`, async () => {
			const frame = await frameOf(item)
			expect(frame.width).toBeCloseTo(360, 0)
			expect(frame.height).toBeGreaterThanOrEqual(44 + 14)
		})
	}

	if (Platform.OS === 'ios') {
		it("renders a two-line track row as many pixels tall as upstream's", async () => {
			expect(upstreamRowPixels()).toBeDefined()
			const frame = await frameOf(items.track!)
			expect(Math.round(frame.height * displayScale)).toBe(upstreamRowPixels()!)
		})

		it("keeps an empty genre line in an artist row, as tall as upstream's", async () => {
			const frame = await frameOf({ ...items.artist!, Genres: [] })
			expect(Math.round(frame.height * displayScale)).toBe(upstreamRowPixels()!)
		})
	}

	it('renders circular rows, release-date sorting and a custom press handler', async () => {
		expect((await frameOf(items.album!, { circular: true })).height).toBeGreaterThan(0)
		expect(
			(await frameOf(items.album!, { sortingByReleasedDate: true })).height,
		).toBeGreaterThan(0)
		expect(
			(await frameOf(items.track!, { onPress: () => {}, queueName: 'Test' })).height,
		).toBeGreaterThan(0)
	})

	it('renders an item without an id or name', async () => {
		expect((await frameOf({ Type: BaseItemKind.Playlist })).height).toBeGreaterThan(0)
	})

	describe('•••', () => {
		const dispatched: { type: string; payload?: { name: string } }[] = []
		const originalDispatch = navigationRef.dispatch
		const originalIsReady = navigationRef.isReady
		const routes: Record<string, string> = {
			artist: 'Artist',
			album: 'Album',
			playlist: 'Playlist',
		}

		beforeEach(() => {
			dispatched.length = 0
			navigationRef.isReady = () => true
			navigationRef.dispatch = ((action: never) => {
				dispatched.push(action)
			}) as typeof navigationRef.dispatch
			recordPresses()
		})

		afterEach(() => {
			navigationRef.dispatch = originalDispatch
			navigationRef.isReady = originalIsReady
			closeContextSheet()
			stopRecordingPresses()
		})

		for (const [name, route] of Object.entries(routes)) {
			it(`opens the context sheet over the list without opening the ${name}`, async () => {
				const item = items[name]!
				await frameOf(item)

				pressNested(
					recognizerOfTestID(`item-row-${item.Id}`),
					recognizerOfIcon('dots-horizontal'),
				)

				expect(useContextSheetStore.getState().context?.item).toBe(item)
				expect(dispatched).toEqual([])
			})

			it(`still opens the ${name} on a row press`, async () => {
				const item = items[name]!
				await frameOf(item)

				pressNested(recognizerOfTestID(`item-row-${item.Id}`))

				expect(dispatched.map((action) => action.payload?.name)).toEqual([route])
				expect(useContextSheetStore.getState().context).toBeUndefined()
			})
		}

		for (const name of ['artist', 'track']) {
			it(`dims only the ••• while it is held on the ${name} row`, async () => {
				const item = items[name]!
				await frameOf(item)

				const [row, dots] = await holdNested(
					300,
					recognizerOfTestID(`item-row-${item.Id}`),
					recognizerOfIcon('dots-horizontal'),
				)

				expect(row!.opacity).toBe(1)
				expect(dots!.opacity).toBeLessThan(1)
			})
		}

		it('opens the context sheet without playing the track', async () => {
			const presses: string[] = []
			const item = items.track!
			await frameOf(item, { onPress: () => void presses.push(item.Id!) })

			pressNested(
				recognizerOfTestID(`item-row-${item.Id}`),
				recognizerOfIcon('dots-horizontal'),
			)

			expect(useContextSheetStore.getState().context?.item).toBe(item)
			expect(presses).toEqual([])
		})
	})
})
