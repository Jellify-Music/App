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

describe('configureDownloadManager', () => {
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
