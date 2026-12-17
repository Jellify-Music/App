import type { NameGuidPair } from '@jellyfin/sdk/lib/generated-client/models'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

type PlayerStore = {
	isPlayerOpen: boolean
	setPlayerOpen: (open: boolean) => void

	displayLyrics: boolean
	setDisplayLyrics: (display: boolean) => void

	/**
	 * The artists shown in the multiple artists sheet. The sheet is open
	 * whenever this is defined.
	 */
	multipleArtists: NameGuidPair[] | undefined
	setMultipleArtists: (artists: NameGuidPair[] | undefined) => void
}

const usePlayerStore = create<PlayerStore>()(
	devtools((set) => ({
		isPlayerOpen: false,
		setPlayerOpen: (open: boolean) => set({ isPlayerOpen: open }),

		displayLyrics: false,
		setDisplayLyrics: (display: boolean) => set({ displayLyrics: display }),

		multipleArtists: undefined,
		setMultipleArtists: (artists: NameGuidPair[] | undefined) =>
			set({ multipleArtists: artists }),
	})),
)

export const useIsPlayerOpen = () => usePlayerStore((state) => state.isPlayerOpen)
export const useDisplayLyrics = () => usePlayerStore((state) => state.displayLyrics)
export const useMultipleArtists = () => usePlayerStore((state) => state.multipleArtists)

export default usePlayerStore
