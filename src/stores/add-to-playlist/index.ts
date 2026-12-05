import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

export type AddToPlaylistSheetParams = {
	tracks: BaseItemDto[]
	source?: BaseItemDto
}

// TODO(#46): replace with the add to playlist sheet store
export const openAddToPlaylistSheet = (_params: AddToPlaylistSheetParams): void => {}
