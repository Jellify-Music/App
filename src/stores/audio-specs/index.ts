import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export type AudioSpecsSheetParams = {
	item: BaseItemDto
	streamingMediaSourceInfo?: MediaSourceInfo
	downloadedMediaSourceInfo?: MediaSourceInfo
}

type AudioSpecsSheetStore = {
	/**
	 * The params for the audio specs sheet. The sheet is open whenever this is defined.
	 */
	params: AudioSpecsSheetParams | undefined
}

const useAudioSpecsSheetStore = create<AudioSpecsSheetStore>()(
	devtools(
		() => ({
			params: undefined,
		}),
		{ name: 'audio-specs-sheet' },
	),
)

export const useAudioSpecsSheet = () => useAudioSpecsSheetStore((state) => state.params)

export const openAudioSpecsSheet = (params: AudioSpecsSheetParams) =>
	useAudioSpecsSheetStore.setState({ params })

export const closeAudioSpecsSheet = () => useAudioSpecsSheetStore.setState({ params: undefined })

export default useAudioSpecsSheetStore
