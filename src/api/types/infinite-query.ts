import type { UseInfiniteQueryOptions, QueryKey } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'

export type BaseItemDtoInfiniteQueryOptions = UseInfiniteQueryOptions<
	BaseItemDto[],
	Error,
	BaseItemDto[],
	QueryKey,
	number
>
