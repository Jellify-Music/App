import { describe, expect, it } from 'bun:test'
import { TracksQueryKey } from '../../../queries/track/keys'

describe('TracksQueryKey', () => {
	it('builds the key with defaults', () => {
		expect(TracksQueryKey(false, false, false, false, undefined, undefined)).toEqual([
			'ALL_TRACKS',
			'ALL_MUSIC_LIBRARIES',
			'favorites:false',
			'unplayed:false',
			false,
			false,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
		])
	})

	it('includes the download count only in downloaded mode', () => {
		const key = TracksQueryKey(
			false,
			true,
			false,
			true,
			undefined,
			3,
			'artist',
			'Name',
			'Ascending',
			['b', 'a'],
			1990,
			2000,
		)
		expect(key.slice(4)).toEqual([
			'true - 3',
			true,
			'artist',
			'Name',
			'Ascending',
			'genres:a,b',
			1990,
			2000,
		])
	})
})
