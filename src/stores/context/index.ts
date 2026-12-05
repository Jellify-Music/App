import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { StackNavigation } from '../../screens/types'

export type ContextSheetParams = {
	item: BaseItemDto
	playlist?: BaseItemDto
	streamingMediaSourceInfo?: MediaSourceInfo
	downloadedMediaSourceInfo?: MediaSourceInfo
	navigation?: StackNavigation
}

type ContextSheetStore = {
	/**
	 * The params for the context sheet. The sheet is open whenever this is defined.
	 */
	context: ContextSheetParams | undefined
}

const useContextSheetStore = create<ContextSheetStore>()(
	devtools(
		() => ({
			context: undefined,
		}),
		// Navigation objects aren't serializable, keep them out of devtools
		{ name: 'context-sheet', serialize: false },
	),
)

export const useContextSheet = () => useContextSheetStore((state) => state.context)

export const openContextSheet = (context: ContextSheetParams) =>
	useContextSheetStore.setState({ context })

export const closeContextSheet = () => useContextSheetStore.setState({ context: undefined })

export default useContextSheetStore
