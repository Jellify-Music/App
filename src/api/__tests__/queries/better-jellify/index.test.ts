import { describe, expect, it } from 'bun:test'
import type { Api } from '@jellyfin/sdk'
import {
	fetchArtistPlaylists,
	fetchBetterJellifyFeatures,
	fetchPopularTracks,
} from '../../../queries/better-jellify'

const requests: string[] = []

const api = (reply: () => Promise<unknown>) =>
	({
		basePath: 'http://server',
		authorizationHeader: 'MediaBrowser Token="token"',
		axiosInstance: {
			get: (url: string) => {
				requests.push(url)
				return reply()
			},
		},
	}) as unknown as Api

describe('Better Jellify', () => {
	it('asks for the playlists an artist is on as the signed-in user', async () => {
		const playlists = [{ Id: 'p', Name: 'Mix', MatchCount: 2 }]
		const result = await fetchArtistPlaylists(
			api(async () => ({ data: { Playlists: playlists } })),
			'artist',
			'user',
		)
		expect(result).toEqual(playlists)
		expect(requests.at(-1)).toBe(
			'http://server/BetterJellify/Artists/artist/Playlists?userId=user',
		)
	})

	it('asks for no tracks when nothing popular is in the library', async () => {
		expect(
			await fetchPopularTracks(
				api(async () => ({ data: {} })),
				'artist',
				'user',
			),
		).toEqual([])
		expect(requests.at(-1)).toBe(
			'http://server/BetterJellify/Artists/artist/PopularTracks?userId=user&limit=20',
		)
	})

	it('has no features on a server without the plugin', async () => {
		const missing = api(() => Promise.reject({ response: { status: 404 } }))
		expect(await fetchBetterJellifyFeatures(missing)).toEqual([])
	})

	it('does not mistake a server error for a missing plugin', async () => {
		const broken = api(() => Promise.reject({ response: { status: 500 } }))
		await expect(fetchBetterJellifyFeatures(broken)).rejects.toBeDefined()
	})
})
