import { useEffect } from 'react'
import { StatusBar as NativeStatusBar } from 'app-statusbar'
import useIsLightMode from '../../../hooks/use-is-light-mode'
import { useIsFocused } from '../../../hooks/use-is-focused'
import { statusBarStyleFor } from './status-bar-style'

interface StatusBarProps {
	invertColors?: boolean | undefined
}

export default function StatusBar({ invertColors }: StatusBarProps): null {
	const isFocused = useIsFocused()

	const isLightMode = useIsLightMode()

	const barStyle = statusBarStyleFor(isLightMode, invertColors)

	useEffect(() => {
		if (!isFocused) return
		NativeStatusBar.setBarStyle(barStyle)
		return () => NativeStatusBar.setBarStyle('default')
	}, [isFocused, barStyle])

	return null
}
