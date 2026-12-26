import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'
import { getSdCardDirectorySync } from '../../../../tests/mocks/app-deviceinfo'
import { DownloadManager } from '../../../../tests/mocks/nitro-ui-player'

const { queryClient } = await import('../../../api/client')
const { default: ALL_DOWNLOADS_KEY } = await import('../../../hooks/downloads/keys')
const { applyDownloadSettings, configureDownloadManager, hasSdCard } = await import('../../storage')
const { useUsageSettingsStore } = await import('../../../stores/settings/usage')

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
			customDownloadPath: null,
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

describe('SD card', () => {
	const sdCard = '/storage/1A2B-3C4D/Android/data/app/files'
	const appliedPath = () => configure.mock.calls.at(-1)![0].customDownloadPath

	beforeEach(() => {
		getSdCardDirectorySync.mockImplementation(() => sdCard)
	})

	afterEach(() => {
		getSdCardDirectorySync.mockImplementation(() => undefined)
		useUsageSettingsStore.setState({ downloadLocation: 'device' })
	})

	test('saves to the device by default, even with a card', () => {
		applyDownloadSettings()
		expect(appliedPath()).toBeNull()
	})

	test('saves to the card when it is chosen', () => {
		useUsageSettingsStore.getState().setDownloadLocation('sd-card')
		applyDownloadSettings()
		expect(appliedPath()).toBe(`${sdCard}/Music`)
	})

	test('saves to the device while the chosen card is out', () => {
		useUsageSettingsStore.getState().setDownloadLocation('sd-card')
		getSdCardDirectorySync.mockImplementation(() => undefined)
		applyDownloadSettings()
		expect(appliedPath()).toBeNull()
	})

	test('hasSdCard follows the card', () => {
		expect(hasSdCard()).toBe(true)
		getSdCardDirectorySync.mockImplementation(() => undefined)
		expect(hasSdCard()).toBe(false)
	})
})
