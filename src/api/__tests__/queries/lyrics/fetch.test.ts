import { describe, expect, it, spyOn } from 'bun:test'
import type { Api } from '@jellyfin/sdk/lib/api'
import { fetchRawLyrics } from '../../../queries/lyrics/utils'
import LyricsQueryKey from '../../../queries/lyrics/keys'

describe('fetchRawLyrics', () => {
	it('throws without a client or an item id', async () => {
		await expect(fetchRawLyrics(undefined, 'id')).rejects.toThrow('Client not initialized')
		await expect(fetchRawLyrics({} as Api, '')).rejects.toThrow('No item ID provided')
	})

	it('resolves to undefined and warns when the request fails', async () => {
		const warn = spyOn(console, 'warn').mockImplementation(() => {})
		const api = {
			axiosInstance: { request: () => Promise.reject(new Error('offline')) },
			basePath: 'http://x',
			configuration: {},
		} as unknown as Api

		expect(await fetchRawLyrics(api, 'id')).toBeUndefined()
		expect(warn.mock.calls[0]![0]).toBe('Failed to fetch lyrics')
		warn.mockRestore()
	})
})

describe('LyricsQueryKey', () => {
	it('keys by track id', () => {
		expect(LyricsQueryKey({ id: 't1' } as never)).toEqual(['TRACK_LYRICS', 't1'])
		expect(LyricsQueryKey(null)).toEqual(['TRACK_LYRICS', undefined])
	})
})
