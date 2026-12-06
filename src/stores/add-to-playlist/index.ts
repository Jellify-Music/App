import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export type AddToPlaylistSheetParams = {
	tracks: BaseItemDto[]
	/**
	 * The item the tracks came from (e.g. an album), shown in the sheet header.
	 * Falls back to the first track when omitted.
	 */
	source?: BaseItemDto
}

type AddToPlaylistSheetStore = {
	/**
	 * The params for the add to playlist sheet. The sheet is open whenever this is defined.
	 */
	params: AddToPlaylistSheetParams | undefined
}

const useAddToPlaylistSheetStore = create<AddToPlaylistSheetStore>()(
	devtools(
		() => ({
			params: undefined,
		}),
		{ name: 'add-to-playlist-sheet' },
	),
)

export const useAddToPlaylistSheet = () => useAddToPlaylistSheetStore((state) => state.params)

export const openAddToPlaylistSheet = (params: AddToPlaylistSheetParams) =>
	useAddToPlaylistSheetStore.setState({ params })

export const closeAddToPlaylistSheet = () =>
	useAddToPlaylistSheetStore.setState({ params: undefined })

export default useAddToPlaylistSheetStore
