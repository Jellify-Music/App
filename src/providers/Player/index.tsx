import BlurredBackground from '../../components/Player/components/blurred-background'
import usePlayerStore from '../../stores/player'
import { createContext, ReactNode, RefObject, use, useRef, useState } from 'react'
import { ScrollViewRef, Sheet, TamaguiElement } from 'tamagui'

interface PlayerContext {
	sheetContainerRef: RefObject<TamaguiElement | null>
	scrollViewRef: RefObject<ScrollViewRef | null>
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
	const sheetContainerRef = useRef<TamaguiElement>(null)
	const scrollViewRef = useRef<ScrollViewRef>(null)

	const [pageHeight, setPageHeight] = useState(0)

	const onScrollViewLayout = (height: number) => {
		setPageHeight(height)
	}

	const value: PlayerContext = {
		sheetContainerRef,
		scrollViewRef,
		pageHeight,
	}

	const { isPlayerOpen } = usePlayerStore()

	// The modal Sheet is portaled to the root host on native, which does not carry
	// React context across, so the provider must live inside Sheet.Container.
	return (
		<Sheet
			open={isPlayerOpen}
			snapPoints={[100]}
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={() => usePlayerStore.setState({ isPlayerOpen: false })}
			transition='quickLessBouncy'
		>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Handle color='primary' />
			<Sheet.Background>
				<BlurredBackground pageHeight={pageHeight} />
			</Sheet.Background>
			<Sheet.Container ref={sheetContainerRef}>
				<PlayerContext value={value}>
					<Sheet.ScrollView
						ref={scrollViewRef}
						flex={1}
						overScrollMode='never'
						showsVerticalScrollIndicator={false}
						pagingEnabled
						onLayout={(event) => onScrollViewLayout(event.nativeEvent.layout.height)}
						padding={0}
					>
						{children}
					</Sheet.ScrollView>
				</PlayerContext>
			</Sheet.Container>
		</Sheet>
	)
}

export const usePlayerContext = () => use(PlayerContext)
