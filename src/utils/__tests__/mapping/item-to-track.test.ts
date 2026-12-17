import { describe, expect, it, mock } from 'bun:test'
import { type BaseItemDto, BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import type { DownloadedTrack } from 'nitro-ui-player'

mock.module('../../../stores/auth/utils', () => ({
	getApi: mock().mockReturnValue({
		basePath: 'https://jellyfin.example.com',
		accessToken: 'token',
	}),
}))

mock.module('../../../api/queries/image/utils', () => ({
	getItemImageUrl: mock().mockReturnValue('https://jellyfin.example.com/image'),
}))

const { mapDtoToTrack, mapDtosToTracks } = await import('../../mapping/item-to-track')

describe('mapDtoToTrack', () => {
	const item: BaseItemDto = {
		Id: 'track-1',
		Name: 'Track',
		Type: BaseItemKind.Audio,
		RunTimeTicks: 0,
	}

	it('leaves the URL empty for streamed tracks so it is resolved later', () => {
		const track = mapDtoToTrack(item, new Map())

		expect(track.url).toBe('')
	})

	it('uses an empty url for downloaded tracks', () => {
		const downloaded = {
			trackId: 'track-1',
			localPath: '/downloads/track-1.mp3',
			originalTrack: { extraPayload: {} },
		} as unknown as DownloadedTrack

		const track = mapDtoToTrack(item, new Map([['track-1', downloaded]]))

		expect(track.url).toBe('')
		expect(track.url).not.toContain('file://')
	})

	it('maps the item fields, auth header and payload', () => {
		const full: BaseItemDto = {
			Id: 'track-2',
			Name: 'Song',
			Album: 'Record',
			AlbumId: 'album-1',
			ArtistItems: [{ Id: 'a', Name: 'Artist' }],
			RunTimeTicks: 5000000,
			ImageBlurHashes: { Primary: { tag: 'hash' } },
			Type: BaseItemKind.Audio,
			Path: '/ignored',
		}

		const track = mapDtoToTrack(full, new Map())

		expect('headers' in track).toBe(false)
		expect(track.id).toBe('track-2')
		expect(track.title).toBe('Song')
		expect(track.artist).toBe('Artist')
		expect(track.album).toBe('Record')
		expect(track.duration).toBe(1)
		expect(track.artwork).toBe('https://jellyfin.example.com/image')

		const payload = track.extraPayload as Record<string, string>
		expect(Object.keys(payload).sort()).toEqual([
			'blurhash',
			'headers',
			'item',
			'mediaSourceInfo',
			'sessionId',
		])
		expect(payload.headers).toEqual({ AUTHORIZATION: 'token' } as never)
		expect(payload.sessionId).toBe('')
		expect(payload.blurhash).toBe('hash')
		expect(payload.mediaSourceInfo).toBe('{}')
		expect(JSON.parse(payload.item).Path).toBeUndefined()
		expect(JSON.parse(payload.item).Id).toBe('track-2')
	})

	it('uses the local artwork and media source info of downloaded tracks', () => {
		const downloaded = {
			trackId: 'track-1',
			localPath: '/d/t.mp3',
			localArtworkPath: '/d/a.jpg',
			originalTrack: { extraPayload: { mediaSourceInfo: JSON.stringify({ Id: 'm' }) } },
		} as unknown as DownloadedTrack

		const track = mapDtoToTrack(item, new Map([['track-1', downloaded]]))

		expect(track.artwork).toBe('file:///d/a.jpg')
		expect((track.extraPayload as Record<string, string>).mediaSourceInfo).toBe('{"Id":"m"}')
	})
})

describe('mapDtosToTracks', () => {
	it('maps every item', () => {
		const tracks = mapDtosToTracks([{ Id: 'a' }, { Id: 'b' }], [])

		expect(tracks.map((t) => t.id)).toEqual(['a', 'b'])
	})
})
