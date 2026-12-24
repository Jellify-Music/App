import React, { createContext, useContext } from 'react'
import { Animated } from 'app-animations'

type SwipeableRowContextValue = {
	tx: Animated.Value
	leftWidth: number
	rightWidth: number
}

const SwipeableRowContext = createContext<SwipeableRowContextValue>({
	tx: new Animated.Value(0),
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
