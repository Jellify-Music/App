import { createContext, type ReactNode, type RefObject, use, useRef, useState } from 'react'
import PagingView, { type PagingViewRef } from '../../components/Global/components/paging-view'

interface PlayerContext {
	scrollViewRef: RefObject<PagingViewRef | null>
	pageHeight: number
}

const PlayerContext = createContext<PlayerContext>({
	scrollViewRef: { current: null },
	pageHeight: 0,
})

interface PlayerProviderProps {
	/** Called with the page the player settles on: 0 for the player, 1 for the queue. */
	onPageChange?: (page: number) => void
	children: ReactNode
}

export const PlayerProvider = ({ onPageChange, children }: PlayerProviderProps) => {
	const scrollViewRef = useRef<PagingViewRef>(null)

	const [pageHeight, setPageHeight] = useState(0)

	const value: PlayerContext = {
		scrollViewRef,
		pageHeight,
	}

	return (
		<PlayerContext value={value}>
			<PagingView ref={scrollViewRef} onLayout={setPageHeight} onPageChange={onPageChange}>
				{children}
			</PagingView>
		</PlayerContext>
	)
}

export const usePlayerContext = () => use(PlayerContext)
