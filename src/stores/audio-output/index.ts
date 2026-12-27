import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

type AudioOutputSheetStore = {
	/** Whether the audio output sheet is open. */
	isOpen: boolean
}

const useAudioOutputSheetStore = create<AudioOutputSheetStore>()(
	devtools(
		() => ({
			isOpen: false,
		}),
		{ name: 'audio-output-sheet' },
	),
)

export const openAudioOutputSheet = () => useAudioOutputSheetStore.setState({ isOpen: true })

export const closeAudioOutputSheet = () => useAudioOutputSheetStore.setState({ isOpen: false })

export default useAudioOutputSheetStore
