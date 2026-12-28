import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

export type ItemRowRoute =
	| { name: 'Artist'; params: { artist: BaseItemDto } }
	| { name: 'Album'; params: { album: BaseItemDto } }
	| { name: 'Playlist'; params: { playlist: BaseItemDto; canEdit: boolean } }
	| { name: 'Genre'; params: { genre: BaseItemDto } }

export type ItemRowPress =
	{ kind: 'play' } | { kind: 'navigate'; route: ItemRowRoute } | { kind: 'none' }

export function getItemRowPress(item: BaseItemDto): ItemRowPress {
	switch (item.Type) {
		// An internet radio station (a TvChannel) plays its live stream, like a track
		case BaseItemKind.Audio:
		case BaseItemKind.TvChannel:
			return { kind: 'play' }
		case BaseItemKind.MusicArtist:
			return { kind: 'navigate', route: { name: 'Artist', params: { artist: item } } }
		case BaseItemKind.MusicAlbum:
			return { kind: 'navigate', route: { name: 'Album', params: { album: item } } }
		case BaseItemKind.Playlist:
			return {
				kind: 'navigate',
				route: { name: 'Playlist', params: { playlist: item, canEdit: true } },
			}
		case BaseItemKind.Genre:
		case BaseItemKind.MusicGenre:
			return { kind: 'navigate', route: { name: 'Genre', params: { genre: item } } }
		default:
			return { kind: 'none' }
	}
}

export function getItemRowDetails(item: BaseItemDto, routeName: string) {
	const isAlbum = item.Type === BaseItemKind.MusicAlbum
	return {
		artistName: item.Type === BaseItemKind.Audio || (isAlbum && !routeName.includes('Artist')),
		productionYear: isAlbum && routeName.includes('Artist'),
		genres: item.Type === BaseItemKind.Playlist || item.Type === BaseItemKind.MusicArtist,
	}
}

export function getPlaylistTrackCount(item: BaseItemDto): number | undefined {
	return item.Type === BaseItemKind.Playlist
		? (item.SongCount ?? item.ChildCount ?? 0)
		: undefined
}
