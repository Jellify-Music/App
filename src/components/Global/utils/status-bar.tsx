import { useEffect } from 'react'
import { StatusBar as NativeStatusBar, type StatusBarStyle } from 'app-statusbar'
import useIsLightMode from '../../../hooks/use-is-light-mode'
import { useIsFocused } from '../../../hooks/use-is-focused'

interface StatusBarProps {
	invertColors?: boolean | undefined
}

export default function StatusBar({ invertColors }: StatusBarProps): null {
	const isFocused = useIsFocused()

	const isLightMode = useIsLightMode()

	const barStyle: StatusBarStyle =
		isLightMode || (invertColors && !isLightMode) ? 'dark-content' : 'light-content'

	useEffect(() => {
		if (!isFocused) return
		NativeStatusBar.setBarStyle(barStyle)
		return () => NativeStatusBar.setBarStyle('default')
	}, [isFocused, barStyle])

	return null
}
