import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import type { DownloadedTrack } from 'nitro-ui-player'
import { getSdCardDirectorySync } from '../../../../tests/mocks/app-deviceinfo'
import {
	copyDownload,
	getFreeSpaceSync,
	removeLeftoverCopies,
} from '../../../../tests/mocks/app-downloadstorage'
import { DownloadManager, PlayerQueue, TrackPlayer } from '../../../../tests/mocks/nitro-ui-player'

const { downloadsToMove } = await import('../../storage/location')
const { MOVE_SPACE_MARGIN, removeOldCopies, saveDownloadLocation } =
	await import('../../storage/move-downloads')
const { default: useDownloadMoveStore } = await import('../../../stores/downloads/move')
const { useUsageSettingsStore } = await import('../../../stores/settings/usage')

const sdCard = '/storage/1A2B-3C4D/Android/data/app/files'
const onDevice = (id: string, fileSize = 100) =>
	({ trackId: id, localPath: `/data/files/${id}.flac`, fileSize }) as DownloadedTrack
const onCard = (id: string, fileSize = 100) =>
	({ trackId: id, localPath: `${sdCard}/Music/${id}.flac`, fileSize }) as DownloadedTrack

const mocked = (fn: unknown) => fn as ReturnType<typeof import('bun:test').mock>
const location = () => useUsageSettingsStore.getState().downloadLocation

beforeEach(() => {
	getSdCardDirectorySync.mockImplementation(() => sdCard)
	mocked(DownloadManager.getAllDownloadedTracks).mockImplementation(async () => [
		onDevice('a'),
		onDevice('b'),
		onCard('c'),
	])
	mocked(DownloadManager.getActiveDownloads).mockImplementation(() => [])
	getFreeSpaceSync.mockImplementation(() => 1_000_000_000)
	copyDownload.mockReset()
	copyDownload.mockImplementation(async () => {})
	removeLeftoverCopies.mockClear()
	mocked(PlayerQueue.updatePlaylist).mockClear()
	mocked(TrackPlayer.updateTracks).mockClear()
})

afterEach(() => {
	getSdCardDirectorySync.mockImplementation(() => undefined)
	useUsageSettingsStore.setState({ downloadLocation: 'device' })
})

describe('downloadsToMove', () => {
	const downloads = [onDevice('a'), onCard('c')]

	test('lists the downloads that are not there yet', () => {
		expect(downloadsToMove(downloads, 'sd-card')).toEqual([onDevice('a')])
		expect(downloadsToMove(downloads, 'device')).toEqual([onCard('c')])
	})

	test('is empty without a card', () => {
		getSdCardDirectorySync.mockImplementation(() => undefined)
		expect(downloadsToMove(downloads, 'device')).toEqual([])
	})
})

describe('saveDownloadLocation', () => {
	test('leaves the downloads where they are unless asked', async () => {
		expect(await saveDownloadLocation('sd-card', false)).toEqual({ status: 'saved' })
		expect(location()).toBe('sd-card')
		expect(copyDownload).not.toHaveBeenCalled()
	})

	test('moves the others to the card, then deletes the originals', async () => {
		expect(await saveDownloadLocation('sd-card', true)).toEqual({ status: 'saved' })
		expect(copyDownload.mock.calls).toEqual([
			['a', `${sdCard}/Music`],
			['b', `${sdCard}/Music`],
		])
		expect(removeLeftoverCopies).toHaveBeenCalledWith(`${sdCard}/Music`, undefined)
		expect(useDownloadMoveStore.getState().progress).toBeUndefined()
	})

	test('moves back to the device', async () => {
		useUsageSettingsStore.setState({ downloadLocation: 'sd-card' })

		await saveDownloadLocation('device', true)
		expect(copyDownload.mock.calls).toEqual([['c', undefined]])
		expect(location()).toBe('device')
	})

	test('refuses a move that does not fit, changing nothing', async () => {
		getFreeSpaceSync.mockImplementation(() => MOVE_SPACE_MARGIN + 199)

		expect(await saveDownloadLocation('sd-card', true)).toEqual({
			status: 'no-space',
			needed: MOVE_SPACE_MARGIN + 200,
			free: MOVE_SPACE_MARGIN + 199,
		})
		expect(location()).toBe('device')
		expect(copyDownload).not.toHaveBeenCalled()
	})

	test('refuses to move while downloads are running', async () => {
		mocked(DownloadManager.getActiveDownloads).mockImplementation(() => [{}])

		expect(await saveDownloadLocation('sd-card', true)).toEqual({ status: 'downloads-active' })
		expect(location()).toBe('device')
	})

	test('refuses without a card', async () => {
		getSdCardDirectorySync.mockImplementation(() => undefined)
		expect(await saveDownloadLocation('sd-card', true)).toEqual({ status: 'no-card' })
	})

	test('stops at the first track that fails', async () => {
		copyDownload.mockImplementation(async (id) => {
			if (id === 'b') throw new Error('ENOSPC')
		})

		expect(await saveDownloadLocation('sd-card', true)).toEqual({
			status: 'failed',
			moved: 1,
			total: 2,
		})
		expect(removeLeftoverCopies).toHaveBeenCalled()
	})

	test('refreshes the queue without editing tracks, before deleting the originals', async () => {
		const calls: string[] = []
		mocked(PlayerQueue.getCurrentPlaylistId).mockImplementationOnce(() => 'queue')
		mocked(PlayerQueue.updatePlaylist).mockImplementationOnce(async () => {
			calls.push('refresh')
		})
		removeLeftoverCopies.mockImplementationOnce(async () => {
			calls.push('remove')
		})

		await saveDownloadLocation('sd-card', true)
		expect(mocked(PlayerQueue.updatePlaylist)).toHaveBeenCalledWith('queue')
		expect(mocked(TrackPlayer.updateTracks)).not.toHaveBeenCalled()
		expect(calls).toEqual(['refresh', 'remove'])
	})

	test('keeps the originals if the player cannot be updated', async () => {
		mocked(PlayerQueue.getCurrentPlaylistId).mockImplementationOnce(() => {
			throw new Error('no player')
		})

		expect(await saveDownloadLocation('sd-card', true)).toEqual({ status: 'saved' })
		expect(removeLeftoverCopies).not.toHaveBeenCalled()
	})
})

describe('removeOldCopies', () => {
	test('keeps the playing track', async () => {
		mocked(TrackPlayer.getState).mockImplementationOnce(async () => ({
			currentTrack: { id: 'a' },
		}))

		await removeOldCopies()
		expect(removeLeftoverCopies).toHaveBeenCalledWith(`${sdCard}/Music`, 'a')
	})

	test('does nothing without a card', async () => {
		getSdCardDirectorySync.mockImplementation(() => undefined)

		await removeOldCopies()
		expect(removeLeftoverCopies).not.toHaveBeenCalled()
	})
})
