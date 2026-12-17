import { describe, expect, it } from 'bun:test'
import getTrackDto, {
	getTrackAlbumId,
	getTrackAlbumInfo,
	getTrackMediaSourceInfo,
	getTrackRating,
} from '../../mapping/track-extra-payload'

const track = {
	extraPayload: {
		item: JSON.stringify({ Id: 't', Album: 'A', AlbumId: 'a', OfficialRating: 'PG' }),
		mediaSourceInfo: JSON.stringify({ Id: 'm' }),
	},
} as never

describe('track extra payload', () => {
	it('round-trips the item and media source through the JSON payload', () => {
		expect(getTrackDto(track)).toEqual({
			Id: 't',
			Album: 'A',
			AlbumId: 'a',
			OfficialRating: 'PG',
		})
		expect(getTrackMediaSourceInfo(track)).toEqual({ Id: 'm' })
		expect(getTrackAlbumId(track)).toBe('a')
		expect(getTrackAlbumInfo(track)).toEqual({ Id: 'a', Name: 'A' })
		expect(getTrackRating(track)).toBe('PG')
	})

	it('returns an empty item for a missing payload', () => {
		expect(getTrackDto(undefined)).toEqual({})
		expect(getTrackAlbumId(undefined)).toBeUndefined()
	})
})
