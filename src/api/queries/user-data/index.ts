import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import { useQuery } from '@tanstack/react-query'
import { QueryAges } from '../../../constants/durations'
import fetchUserData from './utils'
import UserDataQueryKey from './keys'
import { getUser } from '../../../stores/auth/utils'

interface IsFavoriteOptions {
	/**
	 * Ask Jellyfin each time the component mounts, even for an item that carries `UserData`. For one
	 * item on screen, such as the player's or a header's heart: the `UserData` an item was fetched or
	 * queued with can be older than Jellyfin's (#1781).
	 */
	refresh?: boolean
}

/**
 * Whether an item is a favorite.
 *
 * Items from list queries already carry `UserData`, so those only observe the cache (where favorite
 * mutations and the context menu prefetch write fresher values) and never fetch or seed an entry,
 * unless `refresh` asks for it. Seeding one per rendered row grew the persisted cache by an entry
 * for every track ever scrolled past, and refetched every visible row once the entries went stale.
 */
export const useIsFavorite = (item: BaseItemDto, { refresh = false }: IsFavoriteOptions = {}) => {
	const user = getUser()

	const hasItemUserData = Boolean(item.UserData)

	const { data: cachedIsFavorite, isPending } = useQuery({
		queryKey: UserDataQueryKey(user!, item.Id!),
		queryFn: ({ signal }) => fetchUserData(item.Id!, signal),
		select: ({ IsFavorite }) => IsFavorite || false,
		enabled: Boolean(item.Id) && (refresh || !hasItemUserData),
		staleTime: QueryAges.OneHour / 4,
		refetchOnMount: refresh ? 'always' : true,
	})

	return {
		data:
			cachedIsFavorite ??
			(hasItemUserData ? (item.UserData?.IsFavorite ?? false) : undefined),
		isPending: isPending && !hasItemUserData,
	}
}
