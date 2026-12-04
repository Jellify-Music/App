import { type BaseItemDto, CollectionType } from '@jellyfin/sdk/lib/generated-client/models'
import { getUserViewApi } from '@jellyfin/sdk/lib/utils/api'
import { ApiNotAvailableError, UserNotAvailableError } from '../../../../types/errors'
import type { JellifyUser } from '../../../../types/JellifyUser'
import { Api } from '@jellyfin/sdk'

/**
 * Fetches the music libraries the user can access
 *
 * @param api The Jellyfin {@link Api} instance
 * @param user The signed in {@link JellifyUser}
 * @param signal Cancels the request
 * @returns The user's views that are music libraries
 */
export async function fetchMusicLibraries(
	api?: Api,
	user?: JellifyUser,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	if (!api) throw new ApiNotAvailableError()
	if (!user) throw new UserNotAvailableError()

	const response = await getUserViewApi(api).getUserViews({ userId: user.id }, { signal })

	return (
		response.data.Items?.filter((library) => library.CollectionType == CollectionType.Music) ??
		[]
	)
}
