import type { Api } from '@jellyfin/sdk'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { ChannelType } from '@jellyfin/sdk/lib/generated-client/models/channel-type'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order'
import { getLiveTvApi } from '@jellyfin/sdk/lib/utils/api/live-tv-api'
import { isUndefined } from 'lodash'
import type { JellifyUser } from '../../../../types/JellifyUser'

/**
 * Fetches the internet radio stations the user can play.
 *
 * Jellyfin serves radio stations as Live TV channels of type `Radio`, for example from an M3U
 * tuner pointed at a list of station stream URLs.
 *
 * @param api The Jellyfin {@link Api} instance
 * @param user The signed in {@link JellifyUser}
 * @param signal Optional AbortSignal to cancel the request
 * @returns The radio stations, sorted by name
 */
export async function fetchInternetRadios(
	api: Api | undefined,
	user: JellifyUser | undefined,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	if (isUndefined(api)) throw new Error('Client instance not set')
	if (isUndefined(user)) throw new Error('User instance not set')

	const { data } = await getLiveTvApi(api).getLiveTvChannels(
		{
			type: ChannelType.Radio,
			userId: user.id,
			enableImages: true,
			enableUserData: true,
			sortBy: [ItemSortBy.SortName],
			sortOrder: SortOrder.Ascending,
		},
		{ signal },
	)

	return data.Items ?? []
}
