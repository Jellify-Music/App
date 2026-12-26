import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import type { DownloadedTrack, TrackItem } from 'nitro-ui-player'
import { DownloadManager, resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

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
const { downloadItems, DOWNLOAD_BATCH_SIZE } = await import('../../downloads/functions')
const { cancelDownloads, enqueueTracks } = await import('../../downloads/queue')
const { useDownloadQueueStore } = await import('../../../stores/downloads-queue')

const download = (id: string) => ({ trackId: id, originalTrack: { id } }) as DownloadedTrack
const item = (id: string) => ({ Id: id }) as BaseItemDto
const downloadTrack = DownloadManager.downloadTrack as ReturnType<typeof mock>

beforeEach(() => {
	queryClient.clear()
	queryClient.setQueryData(ALL_DOWNLOADS_KEY, [download('a')])
	mapDtosToTracks.mockClear()
	resolveTrackUrls.mockClear()
	downloadTrack.mockClear()
	useDownloadQueueStore.setState({ tracks: {}, stopped: new Set() })
	resetNitroPlayerMock()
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

const items = (count: number) => Array.from({ length: count }, (_, i) => item(`t${i}`))
const queuedIds = () => Object.keys(useDownloadQueueStore.getState().tracks)
const cancelDownload = DownloadManager.cancelDownload as ReturnType<typeof mock>
const getActiveDownloads = DownloadManager.getActiveDownloads as ReturnType<typeof mock>

describe('downloadItems in batches', () => {
	test('looks up and hands over a batch at a time', async () => {
		await downloadItems(items(DOWNLOAD_BATCH_SIZE * 2 + 1))

		expect(resolveTrackUrls.mock.calls.map(([tracks]) => tracks.length)).toEqual([
			DOWNLOAD_BATCH_SIZE,
			DOWNLOAD_BATCH_SIZE,
			1,
		])
		expect(downloadTrack).toHaveBeenCalledTimes(DOWNLOAD_BATCH_SIZE * 2 + 1)
	})

	test('queues every track at once, under its group', async () => {
		const done = downloadItems(items(40), 'artist:x')
		await Promise.resolve()
		await Promise.resolve()
		await new Promise((resolve) => setTimeout(resolve, 0))

		expect(queuedIds()).toHaveLength(40)
		expect(useDownloadQueueStore.getState().tracks.t39!.group).toBe('artist:x')
		await done
	})

	test('asks for each track only once', async () => {
		await downloadItems([item('b'), item('b')])
		await downloadItems([item('b')])

		expect(downloadTrack).toHaveBeenCalledTimes(1)
	})

	test('leaves out what the downloader already has', async () => {
		getActiveDownloads.mockImplementation(() => [{ trackId: 'b' }])

		await downloadItems([item('b'), item('c')])

		expect(mapDtosToTracks.mock.calls[0]![0].map((i) => i.Id)).toEqual(['c'])
	})

	test('hands nothing more over once stopped', async () => {
		resolveTrackUrls.mockImplementationOnce(async (tracks) => {
			await cancelDownloads(items(60).map((i) => i.Id!))
			return tracks.map((track) => ({ ...track, url: 'resolved' }))
		})

		await downloadItems(items(60))

		expect(downloadTrack).not.toHaveBeenCalled()
		expect(resolveTrackUrls).toHaveBeenCalledTimes(1)
		expect(queuedIds()).toEqual([])
	})

	test('stops a track that was stopped while it was being handed over', async () => {
		downloadTrack.mockImplementationOnce(async () => {
			await cancelDownloads(['b'])
			return 'download-b'
		})

		await downloadItems([item('b')])

		expect(cancelDownload).toHaveBeenCalledWith('download-b')
	})

	test('drops a track with nowhere to download it from', async () => {
		resolveTrackUrls.mockImplementationOnce(async (tracks) => tracks)

		await downloadItems([item('b')])

		expect(downloadTrack).not.toHaveBeenCalled()
		expect(queuedIds()).toEqual([])
	})

	test('forgets what it queued when it fails', async () => {
		resolveTrackUrls.mockImplementationOnce(async () => {
			throw new Error('offline')
		})

		await expect(downloadItems([item('b')])).rejects.toThrow('offline')

		expect(queuedIds()).toEqual([])
	})
})

describe('cancelDownloads', () => {
	test('cancels these tracks only, newest first', async () => {
		enqueueTracks([item('b'), item('c')], undefined)
		getActiveDownloads.mockImplementation(() => [
			{ trackId: 'b', downloadId: 'running', createdAt: 1 },
			{ trackId: 'c', downloadId: 'waiting', createdAt: 2 },
			{ trackId: 'other', downloadId: 'other', createdAt: 3 },
		])

		await cancelDownloads(['b', 'c'])

		expect(cancelDownload.mock.calls.map(([id]) => id)).toEqual(['waiting', 'running'])
		expect([...useDownloadQueueStore.getState().stopped]).toEqual(['waiting', 'running'])
		expect(queuedIds()).toEqual([])
	})

	test('carries on past one that cannot be cancelled', async () => {
		getActiveDownloads.mockImplementation(() => [
			{ trackId: 'b', downloadId: 'finished', createdAt: 2 },
			{ trackId: 'c', downloadId: 'waiting', createdAt: 1 },
		])
		cancelDownload.mockImplementationOnce(async () => {
			throw new Error('gone')
		})

		await cancelDownloads(['b', 'c'])

		expect(cancelDownload).toHaveBeenCalledTimes(2)
	})
})
