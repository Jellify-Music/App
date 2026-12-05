import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

export interface AddToPlaylistRowProps {
	tracks: BaseItemDto[]
	source: BaseItemDto | undefined
}

export interface RemoveFromPlaylistRowProps {
	track: BaseItemDto
	playlist: BaseItemDto
}

export interface DeletePlaylistRowProps {
	playlist: BaseItemDto
}
