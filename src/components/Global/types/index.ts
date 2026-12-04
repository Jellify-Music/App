import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'

export type LibrarySectionListData = {
	title: string
	data: BaseItemDto[]
}
