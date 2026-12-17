import { beforeEach, describe, expect, it } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { DownloadedTrack } from 'nitro-ui-player'
import { PlayerQueue } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'
import { networkStatusTypes } from '../../../components/Network/network-status-types'
import { clearPlaylists, filterTracksOnNetworkStatus } from '../../utils/queue'

const dto = (id: string) => ({ Id: id }) as BaseItemDto
const downloaded = (trackId: string) => ({ trackId }) as DownloadedTrack

describe('filterTracksOnNetworkStatus', () => {
	const items = [dto('a'), dto('b'), dto('c')]

	it('returns every item when online', () => {
		expect(filterTracksOnNetworkStatus(networkStatusTypes.ONLINE, items, [])).toBe(items)
	})

	it('returns every item when the status is undefined or null', () => {
		expect(filterTracksOnNetworkStatus(undefined, items, [])).toBe(items)
		expect(filterTracksOnNetworkStatus(null, items, [])).toBe(items)
	})

	it('returns only downloaded items when disconnected', () => {
		expect(
			filterTracksOnNetworkStatus(networkStatusTypes.DISCONNECTED, items, [
				downloaded('a'),
				downloaded('c'),
				downloaded('z'),
			]),
		).toEqual([items[0], items[2]])
	})

	it('returns nothing when disconnected with no downloads', () => {
		expect(filterTracksOnNetworkStatus(networkStatusTypes.DISCONNECTED, items, [])).toEqual([])
	})
})

describe('clearPlaylists', () => {
	beforeEach(() => resetNitroPlayerMock())

	it('deletes every playlist except Android Auto folders', async () => {
		;(
			PlayerQueue.getAllPlaylists as unknown as { mockReturnValue: (v: unknown) => void }
		).mockReturnValue([
			{ id: '1', name: 'queue' },
			{ id: '2', name: 'jellify-aa:Albums' },
			{ id: '3', name: 'other' },
		])

		await clearPlaylists()

		expect(PlayerQueue.deletePlaylist).toHaveBeenCalledTimes(2)
		expect(PlayerQueue.deletePlaylist).toHaveBeenCalledWith('1')
		expect(PlayerQueue.deletePlaylist).toHaveBeenCalledWith('3')
	})
})
