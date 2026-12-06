import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import type { DownloadedTrack, TrackItem } from 'nitro-ui-player'
import { DownloadManager } from '../../../../tests/mocks/nitro-ui-player'

const mapDtosToTracks = mock((items: BaseItemDto[], _downloaded: DownloadedTrack[]) =>
	items.map((item) => ({ id: item.Id!, url: '' }) as TrackItem),
)
const resolveTrackUrls = mock(async (tracks: TrackItem[], _source: string) =>
	tracks.map((track) => ({ ...track, url: 'resolved' })),
)

mock.module('../../../utils/mapping/item-to-track', () => ({ mapDtosToTracks }))
mock.module('../../../utils/fetching/track-media-info', () => ({ default: resolveTrackUrls }))

const { queryClient } = await import('../../../api/client')
const { default: ALL_DOWNLOADS_KEY } = await import('../../downloads/keys')
const { downloadItems } = await import('../../downloads/functions')

const download = (id: string) => ({ trackId: id, originalTrack: { id } }) as DownloadedTrack
const item = (id: string) => ({ Id: id }) as BaseItemDto
const downloadTrack = DownloadManager.downloadTrack as ReturnType<typeof mock>

beforeEach(() => {
	queryClient.clear()
	queryClient.setQueryData(ALL_DOWNLOADS_KEY, [download('a')])
	mapDtosToTracks.mockClear()
	resolveTrackUrls.mockClear()
	downloadTrack.mockClear()
})

describe('downloadItems', () => {
	test('skips items that are already downloaded', async () => {
		await downloadItems([item('a'), item('b'), item('c')])

		expect(mapDtosToTracks.mock.calls[0]![0].map((i) => i.Id)).toEqual(['b', 'c'])
		expect(mapDtosToTracks.mock.calls[0]![1]).toEqual([])
		expect(downloadTrack.mock.calls.map(([track]) => (track as TrackItem).id)).toEqual([
			'b',
			'c',
		])
	})

	test('resolves the urls with the download profile', async () => {
		await downloadItems([item('b')])

		expect(resolveTrackUrls.mock.calls[0]![1]).toBe('download')
		expect((downloadTrack.mock.calls[0]![0] as TrackItem).url).toBe('resolved')
	})

	test('downloads nothing when every item is downloaded', async () => {
		await downloadItems([item('a')])

		expect(downloadTrack).not.toHaveBeenCalled()
	})
})
