import { describe, expect, it } from 'bun:test'
import { ArtistAlbumsQueryKey, ArtistQueryKey } from '../../../queries/artist/keys'

describe('artist query keys', () => {
	it('builds the artist key', () => {
		expect(ArtistQueryKey('a')).toEqual(['ARTIST_BY_ID', 'a'])
	})

	it('falls back to ALL_MUSIC_LIBRARIES without a library', () => {
		expect(ArtistAlbumsQueryKey('a', undefined)).toEqual([
			'ARTIST_ALBUMS',
			'a',
			'ALL_MUSIC_LIBRARIES',
		])
		expect(ArtistAlbumsQueryKey('a', 'lib')).toEqual(['ARTIST_ALBUMS', 'a', 'lib'])
	})
})
