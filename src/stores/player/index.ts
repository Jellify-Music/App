import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

type PlayerStore = {
	isPlayerOpen: boolean
	setPlayerOpen: (open: boolean) => void

	displayLyrics: boolean
	setDisplayLyrics: (display: boolean) => void
}

const usePlayerStore = create<PlayerStore>()(
	devtools((set) => ({
		isPlayerOpen: false,
		setPlayerOpen: (open: boolean) => set({ isPlayerOpen: open }),

		displayLyrics: false,
		setDisplayLyrics: (display: boolean) => set({ displayLyrics: display }),
	})),
)

export const useIsPlayerOpen = () => usePlayerStore((state) => state.isPlayerOpen)
export const useDisplayLyrics = () => usePlayerStore((state) => state.displayLyrics)

export default usePlayerStore
