import { describe, expect, it } from 'bun:test'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import {
	getItemRowDetails,
	getItemRowPress,
	getPlaylistTrackCount,
} from '../../../Global/components/item-row-utils'

const of = (Type: BaseItemKind, extra: BaseItemDto = {}): BaseItemDto => ({
	Id: 'x',
	Type,
	...extra,
})

describe('getItemRowPress', () => {
	it('plays audio', () => {
		expect(getItemRowPress(of(BaseItemKind.Audio))).toEqual({ kind: 'play' })
	})

	it('plays internet radio stations', () => {
		expect(getItemRowPress(of(BaseItemKind.TvChannel))).toEqual({ kind: 'play' })
	})

	it('pushes the genre route for genres', () => {
		const genre = of(BaseItemKind.Genre)
		const musicGenre = of(BaseItemKind.MusicGenre)
		expect(getItemRowPress(genre)).toEqual({
			kind: 'navigate',
			route: { name: 'Genre', params: { genre } },
		})
		expect(getItemRowPress(musicGenre)).toEqual({
			kind: 'navigate',
			route: { name: 'Genre', params: { genre: musicGenre } },
		})
	})

	it('pushes artist, album and playlist routes', () => {
		const artist = of(BaseItemKind.MusicArtist)
		const album = of(BaseItemKind.MusicAlbum)
		const playlist = of(BaseItemKind.Playlist)
		expect(getItemRowPress(artist)).toEqual({
			kind: 'navigate',
			route: { name: 'Artist', params: { artist } },
		})
		expect(getItemRowPress(album)).toEqual({
			kind: 'navigate',
			route: { name: 'Album', params: { album } },
		})
		expect(getItemRowPress(playlist)).toEqual({
			kind: 'navigate',
			route: { name: 'Playlist', params: { playlist, canEdit: true } },
		})
	})

	it('does nothing for other types', () => {
		expect(getItemRowPress(of(BaseItemKind.Folder))).toEqual({ kind: 'none' })
	})
})

describe('getItemRowDetails', () => {
	it('shows the artist for audio on any route', () => {
		expect(getItemRowDetails(of(BaseItemKind.Audio), 'ArtistTracks').artistName).toBe(true)
	})

	it('switches albums to the year line on routes containing Artist', () => {
		const album = of(BaseItemKind.MusicAlbum)
		expect(getItemRowDetails(album, 'Search')).toEqual({
			artistName: true,
			productionYear: false,
			genres: false,
		})
		expect(getItemRowDetails(album, 'Artists')).toEqual({
			artistName: false,
			productionYear: true,
			genres: false,
		})
	})

	it('shows genres for playlists and artists only', () => {
		expect(getItemRowDetails(of(BaseItemKind.Playlist), '').genres).toBe(true)
		expect(getItemRowDetails(of(BaseItemKind.MusicArtist), '').genres).toBe(true)
		expect(getItemRowDetails(of(BaseItemKind.Audio), '').genres).toBe(false)
	})
})

describe('getPlaylistTrackCount', () => {
	it('prefers SongCount, then ChildCount, then 0', () => {
		const p = BaseItemKind.Playlist
		expect(getPlaylistTrackCount(of(p, { SongCount: 3, ChildCount: 9 }))).toBe(3)
		expect(getPlaylistTrackCount(of(p, { ChildCount: 9 }))).toBe(9)
		expect(getPlaylistTrackCount(of(p))).toBe(0)
		expect(getPlaylistTrackCount(of(BaseItemKind.Audio))).toBeUndefined()
	})
})
