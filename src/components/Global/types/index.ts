import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'

export type LibrarySectionListData = {
	title: string
	data: BaseItemDto[]
}

export type LibrarySectionListRenderItemInfo = {
	item: BaseItemDto
	index: number
	section: LibrarySectionListData
}
