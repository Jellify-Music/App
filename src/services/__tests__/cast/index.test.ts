import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import { Cast, resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

const updateCastTrackMediaInfo = mock(async (_tracks: TrackItem[]) => {})

mock.module('../../cast/utils/track-media-info', () => ({ updateCastTrackMediaInfo }))

const { default: registerCast } = await import('../../cast')

type NeedCastUrls = (tracks: TrackItem[]) => Promise<void>

const registered = () => Cast.onTracksNeedCastUrls.mock.calls.at(-1)?.[0] as NeedCastUrls

beforeEach(() => {
	resetNitroPlayerMock()
	updateCastTrackMediaInfo.mockClear()
})

describe('registerCast', () => {
	it('registers one Cast URL callback', () => {
		registerCast()

		expect(Cast.onTracksNeedCastUrls).toHaveBeenCalledTimes(1)
	})

	it('ignores an empty request', async () => {
		registerCast()

		await registered()([])

		expect(updateCastTrackMediaInfo).not.toHaveBeenCalled()
	})

	it('resolves the requested tracks', async () => {
		registerCast()
		const tracks = [{ id: 'a' }, { id: 'b' }] as TrackItem[]

		await registered()(tracks)

		expect(updateCastTrackMediaInfo).toHaveBeenCalledWith(tracks)
	})
})
