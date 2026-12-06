import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getInstantMixApi } from '@jellyfin/sdk/lib/utils/api'
import { isUndefined } from 'lodash'
import { ApiLimits } from '../../../../configs/querying/index.config'
import type { Api } from '@jellyfin/sdk'
import type { JellifyUser } from '../../../../types/JellifyUser'
/**
 * Fetches an instant mix for a given item
 * @param api The Jellyfin {@link Api} instance
 * @param user The Jellyfin {@link JellifyUser} instance
 * @param item The item to fetch an instant mix for
 * @param signal Optional AbortSignal to cancel the request
 * @returns A promise of a {@link BaseItemDto} array, be it empty or not
 */
export function fetchInstantMixFromItem(
	api: Api | undefined,
	user: JellifyUser | undefined,
	item: BaseItemDto,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	return new Promise((resolve, reject) => {
		if (isUndefined(api)) return reject(new Error('Client not initialized'))
		if (isUndefined(user)) return reject(new Error('User not initialized'))

		getInstantMixApi(api)
			.getInstantMixFromItem(
				{
					itemId: item.Id!,
					userId: user.id,
					limit: ApiLimits.InstantMix,
					enableUserData: true,
				},
				{
					signal,
				},
			)
			.then(({ data }) => {
				if (data.Items) return resolve(data.Items)
				return resolve([])
			})
			.catch((error) => {
				console.error(error)
				return reject(error)
			})
	})
}
