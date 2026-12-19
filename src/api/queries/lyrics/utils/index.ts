import { Api } from '@jellyfin/sdk/lib/api'
import { isEmpty, isUndefined } from 'lodash'
import { getLyricApi } from '@jellyfin/sdk/lib/utils/api'
import type { LyricDto } from '@jellyfin/sdk/lib/generated-client/models'

/**
 * Fetch raw lyrics text for a given track item.
 */
export async function fetchRawLyrics(
	api: Api | undefined,
	itemId: string,
	signal?: AbortSignal,
): Promise<LyricDto['Lyrics'] | undefined> {
	if (isUndefined(api)) throw new Error('Client not initialized')
	if (isEmpty(itemId)) throw new Error('No item ID provided')

	try {
		const lyricsApi = getLyricApi(api)
		const { data } = await lyricsApi.getLyrics({ itemId }, { signal })

		// Some SDK versions may wrap text; defensively unwrap
		return data.Lyrics
	} catch (e) {
		console.warn('Failed to fetch lyrics', e)
		return undefined
	}
}
