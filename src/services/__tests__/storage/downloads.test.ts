import { beforeEach, describe, expect, test } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'
import { DownloadManager } from '../../../../tests/mocks/nitro-ui-player'

const { queryClient } = await import('../../../api/client')
const { default: ALL_DOWNLOADS_KEY } = await import('../../../hooks/downloads/keys')
const { configureDownloadManager } = await import('../../storage')

const download = (id: string) => ({ trackId: id, originalTrack: { id } }) as DownloadedTrack
const configure = DownloadManager.configure as ReturnType<typeof import('bun:test').mock>
const onDownloadComplete = DownloadManager.onDownloadComplete as ReturnType<
	typeof import('bun:test').mock
>

beforeEach(() => {
	queryClient.clear()
	configure.mockClear()
	onDownloadComplete.mockClear()
})

const onDownloadStateChange = DownloadManager.onDownloadStateChange as ReturnType<
	typeof import('bun:test').mock
>
const { enqueueTracks, markHandedOver } = await import('../../../hooks/downloads/queue')
const { useDownloadQueueStore } = await import('../../../stores/downloads-queue')

describe('configureDownloadManager', () => {
	test('takes a track off the queue when it finishes, fails or is cancelled', () => {
		onDownloadStateChange.mockClear()
		configureDownloadManager()
		const changed = onDownloadStateChange.mock.calls[0]![0] as (
			downloadId: string,
			trackId: string,
			state: string,
		) => void
		const complete = onDownloadComplete.mock.calls[0]![0] as (d: DownloadedTrack) => void
		const queued = () => Object.keys(useDownloadQueueStore.getState().tracks)

		enqueueTracks([{ Id: 'a' }, { Id: 'b' }, { Id: 'c' }], undefined)
		markHandedOver(
			new Map([
				['a', '1'],
				['b', '2'],
				['c', '3'],
			]),
		)

		// An earlier attempt at the track says nothing about this one
		changed('old', 'a', 'cancelled')
		expect(queued()).toEqual(['a', 'b', 'c'])

		changed('1', 'a', 'cancelled')
		changed('2', 'b', 'failed')
		complete(download('c'))
		expect(queued()).toEqual([])
	})

	test('configures the manager with the upstream options', () => {
		configureDownloadManager()

		expect(configure).toHaveBeenCalledWith({
			maxConcurrentDownloads: 3,
			autoRetry: true,
			maxRetryAttempts: 2,
			backgroundDownloadsEnabled: true,
			downloadArtwork: true,
			wifiOnlyDownloads: false,
			storageLocation: 'private',
		})
	})

	test('appends completed downloads to the cache without de-duplication', () => {
		configureDownloadManager()
		const complete = onDownloadComplete.mock.calls[0]![0] as (d: DownloadedTrack) => void

		complete(download('a'))
		expect(queryClient.getQueryData<DownloadedTrack[]>(ALL_DOWNLOADS_KEY)).toEqual([
			download('a'),
		])
		complete(download('a'))
		expect(queryClient.getQueryData<DownloadedTrack[]>(ALL_DOWNLOADS_KEY)).toHaveLength(2)
	})
})
