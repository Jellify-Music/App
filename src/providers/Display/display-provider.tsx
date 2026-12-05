import { createContext, useContext, useState, type Dispatch, type SetStateAction } from 'react'
import { useRootContext } from 'nitro-ui-renderer'
import { sizeTokens } from '../../theme/tokens'

interface DisplayContext {
	numberOfColumns: number
	horizontalItems: number

	display: 'grid' | 'list'

	setDisplay: Dispatch<SetStateAction<'grid' | 'list'>>
}

const DisplayContextInitializer = () => {
	const viewController = useRootContext()

	const [width] = useState(() => viewController.view.getFrame().width)

	const [numberOfColumns] = useState<number>(Math.floor(width / sizeTokens['12']))

	const [display, setDisplay] = useState<'grid' | 'list'>('grid')

	const [horizontalItems] = useState<number>(width > 800 ? 30 : 15)

	return {
		numberOfColumns,
		horizontalItems,
		display,
		setDisplay,
	}
}

const DisplayContext = createContext<DisplayContext>({
	numberOfColumns: 0,
	horizontalItems: 0,
	display: 'grid',
	setDisplay: () => {},
})

export const DisplayProvider = ({ children }: { children: React.ReactNode }) => {
	const context = DisplayContextInitializer()

	return <DisplayContext value={context}>{children}</DisplayContext>
}

export const useDisplayContext = () => useContext(DisplayContext)
