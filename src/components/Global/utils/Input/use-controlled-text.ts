import { useLayoutEffect, useState, type RefObject } from 'react'

interface TextTarget {
	text: string
	setText: (text: string) => void
}

export default function useControlledText(
	value: string | undefined,
	target: RefObject<TextTarget | null>,
	onChangeText: ((text: string) => void) | undefined,
) {
	const [lastNativeText, setLastNativeText] = useState(value ?? '')

	useLayoutEffect(() => {
		if (value === undefined || value === lastNativeText) return
		const input = target.current
		if (!input || input.text !== lastNativeText) return
		input.setText(value)
		setLastNativeText(value)
	}, [value, lastNativeText, target])

	return (text: string) => {
		onChangeText?.(text)
		setLastNativeText(text)
	}
}
