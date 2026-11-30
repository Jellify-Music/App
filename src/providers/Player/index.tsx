import { createContext, ReactNode, RefObject, use, useRef, useState } from 'react'
import { ScrollView, ScrollViewRef, Sheet } from 'tamagui'

interface PlayerContext {
	scrollViewRef: RefObject<ScrollViewRef | null>
	pageHeight: number
}

const PlayerContext = createContext<PlayerContext>({
	scrollViewRef: { current: null },
	pageHeight: 0,
})

interface PlayerProviderProps {
	children: ReactNode
}

export const PlayerProvider = ({ children }: PlayerProviderProps) => {
	const scrollViewRef = useRef<ScrollView>(null)

	const [pageHeight, setPageHeight] = useState(0)

	const onLayout = (height: number) => {
		setPageHeight(height)
	}

	const value: PlayerContext = {
		scrollViewRef: scrollViewRef,
		pageHeight: pageHeight,
	}

	return (
		<PlayerContext value={value}>
			<Sheet.ScrollView
				flex={1}
				ref={scrollViewRef}
				overScrollMode='never'
				showsVerticalScrollIndicator={false}
				onLayout={(event) => onLayout(event.nativeEvent.layout.height)}
				pagingEnabled
			>
				{children}
			</Sheet.ScrollView>
		</PlayerContext>
	)
}

export const usePlayerContext = () => use(PlayerContext)
