import { useNavigation } from 'nitro-ui-navigation'
import { useEffect, useState } from 'react'

export function useIsFocused(): boolean {
	const navigation = useNavigation()
	const [focused, setFocused] = useState(() => navigation.isFocused())

	useEffect(() => {
		setFocused(navigation.isFocused())
		const unsubscribeFocus = navigation.addListener('focus', () => setFocused(true))
		const unsubscribeBlur = navigation.addListener('blur', () => setFocused(false))
		return () => {
			unsubscribeFocus()
			unsubscribeBlur()
		}
	}, [navigation])

	return focused
}
