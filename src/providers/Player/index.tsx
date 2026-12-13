import usePlayerStore, { useIsPlayerOpen } from '../../stores/player'
import { createContext, type ReactNode, type RefObject, use, useRef, useState } from 'react'
import type { ViewRef } from 'nitro-ui-renderer'
import Sheet, { type PagingScrollViewRef } from '../../components/Global/components/sheet'

interface PlayerContext {
	sheetContainerRef: RefObject<ViewRef | null>
	scrollViewRef: RefObject<PagingScrollViewRef | null>
	pageHeight: number
}

const PlayerContext = createContext<PlayerContext>({
	sheetContainerRef: { current: null },
	scrollViewRef: { current: null },
	pageHeight: 0,
})

interface PlayerProviderProps {
	children: ReactNode
}

export const PlayerProvider = ({ children }: PlayerProviderProps) => {
	const sheetContainerRef = useRef<ViewRef>(null)
	const scrollViewRef = useRef<PagingScrollViewRef>(null)

	const [pageHeight, setPageHeight] = useState(0)

	const onScrollViewLayout = (height: number) => {
		setPageHeight(height)
	}

	const value: PlayerContext = {
		sheetContainerRef,
		scrollViewRef,
		pageHeight,
	}

	const isPlayerOpen = useIsPlayerOpen()

	return (
		<Sheet
			open={isPlayerOpen}
			snapPoints={[100]}
			modal
			closeOnBack
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={() => usePlayerStore.setState({ isPlayerOpen: false })}
			transition='quickLessBouncy'>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Container ref={sheetContainerRef}>
				<PlayerContext value={value}>
					<Sheet.PagingScrollView ref={scrollViewRef} onLayout={onScrollViewLayout}>
						{children}
					</Sheet.PagingScrollView>
				</PlayerContext>
			</Sheet.Container>
		</Sheet>
	)
}

export const usePlayerContext = () => use(PlayerContext)
