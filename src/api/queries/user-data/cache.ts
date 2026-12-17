import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import type { UserItemDataDto } from '@jellyfin/sdk/lib/generated-client'
import { queryClient } from '../../client'
import { getUser } from '../../../stores/auth/utils'
import UserDataQueryKey from './keys'

export function setQueryUserDataForItem(item: BaseItemDto, userItemData?: UserItemDataDto) {
	const user = getUser()

	const userData = userItemData || item.UserData

	if (!user) {
		console.error('No user found in store')
		return
	}

	if (!userData) return

	queryClient.setQueryData<UserItemDataDto>(UserDataQueryKey(user, item.Id), () => {
		return userData
	})
}

/**
 * Reads whether an item is a favorite without a mounted query observer.
 *
 * User data is only cached for items that were fetched individually or toggled in the app (see
 * `useIsFavorite`), so most items have no cache entry. A cached entry wins when present, since it
 * reflects favorite toggles made in the app; otherwise fall back to the `UserData` carried on the
 * item itself (e.g. the snapshot stored with a downloaded track).
 */
export function getIsFavoriteFromCache(item: BaseItemDto | undefined): boolean {
	const user = getUser()

	if (!user || !item?.Id) return false

	const cached = queryClient.getQueryData<UserItemDataDto>(UserDataQueryKey(user, item.Id))

	return (cached ?? item.UserData)?.IsFavorite ?? false
}
