import { describe, expect, it, mock } from 'bun:test'

const calls: string[] = []
let options: { mutationFn: () => Promise<boolean>; networkMode: string } | undefined

const refetcher = (name: string, ms: number) => () => ({
	refetch: async () => {
		calls.push(`start:${name}`)
		await new Promise((resolve) => setTimeout(resolve, ms))
		calls.push(`end:${name}`)
		if (name === 'playlists') throw new Error('failed')
	},
})

mock.module('@tanstack/react-query', () => ({
	useMutation: (value: typeof options) => {
		options = value
		return value
	},
}))
mock.module('../../../queries/recents', () => ({
	useRecentlyPlayedTracks: refetcher('recent-tracks', 5),
	useRecentArtists: refetcher('recent-artists', 0),
}))
mock.module('../../../queries/frequents', () => ({
	useFrequentlyPlayedTracks: refetcher('frequent-tracks', 10),
	useFrequentlyPlayedArtists: refetcher('frequent-artists', 0),
}))
mock.module('../../../queries/playlist', () => ({
	useUserPlaylists: refetcher('playlists', 15),
}))

const { default: useHomeQueries } = await import('../../../mutations/home')

describe('useHomeQueries', () => {
	it('refetches tracks and playlists first, then artists, and resolves true when one fails', async () => {
		useHomeQueries()

		expect(options?.networkMode).toBe('online')
		expect(await options?.mutationFn()).toBe(true)

		const firstArtistStart = Math.min(
			calls.indexOf('start:frequent-artists'),
			calls.indexOf('start:recent-artists'),
		)
		const lastWaveOneEnd = Math.max(
			calls.indexOf('end:recent-tracks'),
			calls.indexOf('end:frequent-tracks'),
			calls.indexOf('end:playlists'),
		)
		expect(firstArtistStart).toBeGreaterThan(lastWaveOneEnd)
		expect(calls.filter((call) => call.startsWith('start:'))).toHaveLength(5)
	})
})
