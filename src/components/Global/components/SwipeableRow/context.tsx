import React, { createContext, useContext } from 'react'
import { AnimatedValue } from '../../utils/Animated'

type SwipeableRowContextValue = {
	tx: AnimatedValue
	menuOpenSV: { value: boolean }
	leftWidth: number
	rightWidth: number
}

const SwipeableRowContext = createContext<SwipeableRowContextValue>({
	tx: new AnimatedValue(0),
	menuOpenSV: { value: false },
	leftWidth: 0,
	rightWidth: 0,
})

export function SwipeableRowProvider({
	children,
	value,
}: {
	children: React.ReactNode
	value: SwipeableRowContextValue
}) {
	return <SwipeableRowContext.Provider value={value}>{children}</SwipeableRowContext.Provider>
}

export function useSwipeableRowContext(): SwipeableRowContextValue {
	return useContext(SwipeableRowContext)
}
