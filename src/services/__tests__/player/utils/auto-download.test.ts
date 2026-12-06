import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import { DownloadManager } from '../../../../../tests/mocks/nitro-ui-player'

const resolve = mock(async (tracks: TrackItem[], _source: string) =>
	tracks.map((t) => ({ ...t, url: 'resolved' })),
)
mock.module('../../../../utils/fetching/track-media-info', () => ({ default: resolve }))

const { useUsageSettingsStore } = await import('../../../../stores/settings/usage')
const { default: handleAutoDownload } = await import('../../../player/utils/auto-download')

const track = (id: string) => ({ id, url: '' }) as unknown as TrackItem

let n = 0
const freshTrack = () => track(`t${n++}`)

beforeEach(() => {
	useUsageSettingsStore.setState({ autoDownload: true })
	resolve.mockClear()
	;(DownloadManager.downloadTrack as ReturnType<typeof mock>).mockClear()
	;(DownloadManager.isTrackDownloaded as ReturnType<typeof mock>).mockImplementation(
		async () => false,
	)
	;(DownloadManager.isDownloading as ReturnType<typeof mock>).mockImplementation(() => false)
})

describe('handleAutoDownload', () => {
	test('does nothing at or below 30%', async () => {
		await handleAutoDownload(30, 100, freshTrack())
		await handleAutoDownload(10, 100, freshTrack())
		expect(DownloadManager.downloadTrack).not.toHaveBeenCalled()
	})

	test('does nothing when the setting is off', async () => {
		useUsageSettingsStore.setState({ autoDownload: false })
		await handleAutoDownload(50, 100, freshTrack())
		expect(DownloadManager.downloadTrack).not.toHaveBeenCalled()
	})

	test('downloads with the download profile past 30%', async () => {
		const t = freshTrack()
		await handleAutoDownload(31, 100, t)
		expect(resolve).toHaveBeenCalledWith([t], 'download')
		expect(DownloadManager.downloadTrack).toHaveBeenCalledTimes(1)
		expect(DownloadManager.downloadTrack).toHaveBeenCalledWith({ ...t, url: 'resolved' })
	})

	test('downloads a track once per session', async () => {
		const t = freshTrack()
		await handleAutoDownload(40, 100, t)
		await handleAutoDownload(41, 100, t)
		await handleAutoDownload(42, 100, t)
		expect(DownloadManager.downloadTrack).toHaveBeenCalledTimes(1)
	})

	test('skips downloaded tracks', async () => {
		;(DownloadManager.isTrackDownloaded as ReturnType<typeof mock>).mockImplementation(
			async () => true,
		)
		await handleAutoDownload(50, 100, freshTrack())
		expect(DownloadManager.downloadTrack).not.toHaveBeenCalled()
	})

	test('skips tracks being downloaded', async () => {
		;(DownloadManager.isDownloading as ReturnType<typeof mock>).mockImplementation(() => true)
		await handleAutoDownload(50, 100, freshTrack())
		expect(DownloadManager.downloadTrack).not.toHaveBeenCalled()
	})

	test('does not retry a skipped track later in the session', async () => {
		const t = freshTrack()
		;(DownloadManager.isTrackDownloaded as ReturnType<typeof mock>).mockImplementation(
			async () => true,
		)
		await handleAutoDownload(50, 100, t)
		;(DownloadManager.isTrackDownloaded as ReturnType<typeof mock>).mockImplementation(
			async () => false,
		)
		await handleAutoDownload(60, 100, t)
		expect(DownloadManager.downloadTrack).not.toHaveBeenCalled()
	})

	test('passes the track on when resolving fails to improve it', async () => {
		const t = freshTrack()
		resolve.mockImplementationOnce(async (tracks) => tracks)
		await handleAutoDownload(50, 100, t)
		expect(DownloadManager.downloadTrack).toHaveBeenCalledWith(t)
	})
})
