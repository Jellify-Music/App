import {
	type BaseItemDto,
	BaseItemKind,
	ItemFields,
} from '@jellyfin/sdk/lib/generated-client/models'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api'
import { ApiLimits } from '../../../../configs/querying/index.config'
import { Api } from '@jellyfin/sdk'
import { isUndefined, orderBy } from 'lodash'
import type { JellifyLibrary } from '../../../../types/JellifyLibrary'
import { fetchMusicLibraryIds } from '../../libraries/utils/music-libraries'

/**
 * Fetches the albums most recently added to the user's music.
 *
 * The latest media endpoint needs a library to look in, so when no library is selected
 * each music library is queried and the newest albums across all of them are kept.
 *
 * @param api The Jellyfin {@link Api} instance
 * @param library The selected {@link JellifyLibrary}, or `undefined` for all music libraries
 * @param page The page to fetch. The latest media endpoint isn't paginated, so this is unused
 * @param signal Optional AbortSignal to cancel the request
 * @returns The most recently added albums, newest first
 */
export async function fetchRecentlyAdded(
	api: Api | undefined,
	library: JellifyLibrary | undefined,
	page: number,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	if (isUndefined(api)) throw new Error('Client instance not set')

	try {
		const libraryIds = await fetchMusicLibraryIds(library)

		const latest = await Promise.all(
			libraryIds.map((parentId) =>
				getLibraryApi(api)
					.getLatestMedia(
						{
							parentId,
							limit: ApiLimits.Discover,
							enableUserData: true,
							includeItemTypes: [BaseItemKind.MusicAlbum],
							fields: [ItemFields.ParentId, ItemFields.Tags, ItemFields.DateCreated],
						},
						{
							signal,
						},
					)
					.then(({ data }) => data ?? []),
			),
		)

		if (latest.length === 1) return latest[0]

		return orderBy(latest.flat(), ({ DateCreated }) => DateCreated ?? '', 'desc').slice(
			0,
			ApiLimits.Discover,
		)
	} catch (error) {
		console.error(error)
		throw error
	}
}
