import { LibrariesQueryKey } from './keys'
import { fetchMusicLibraries } from './utils'
import type { UndefinedInitialDataOptions } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import { getApi, getUser } from '../../../stores/auth/utils'

export const LibrariesQuery = () =>
	({
		queryKey: LibrariesQueryKey(getApi(), getUser()),
		queryFn: ({ signal }) => fetchMusicLibraries(getApi(), getUser(), signal),
		staleTime: 0, // Refetch on mount
		enabled: Boolean(getApi() && getUser()),
	}) as UndefinedInitialDataOptions<BaseItemDto[], Error, BaseItemDto[]>
