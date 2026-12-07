import { createContext, useContext } from 'react'
import {
	Keyboard,
	useRootContext,
	type Point,
	type TextInputRef,
	type ViewController,
} from 'nitro-ui-renderer'

/** React Native's ScrollView `keyboardShouldPersistTaps`: which taps reach the content while the keyboard is open. */
export type KeyboardShouldPersistTaps = 'always' | 'never' | 'handled'

const persistence: Record<KeyboardShouldPersistTaps, number> = { never: 0, handled: 1, always: 2 }

const textInputs = new Set<TextInputRef>()
let keyboardOwner: TextInputRef | undefined

/** The `keyboardShouldPersistTaps` of the scroll views around a view, undefined outside any. */
export const KeyboardTapsContext = createContext<KeyboardShouldPersistTaps | undefined>(undefined)

/** An input owns the keyboard it opened until the keyboard closes, even if Android drops its focus when a list detaches its row. */
export function registerTextInput(input: TextInputRef, controller: ViewController) {
	textInputs.add(input)
	let previous = controller.keyboardInset
	const subscription = controller.addOnKeyboardInsetChangedListener((inset) => {
		if (inset > 0 && input.isFocused) keyboardOwner = input
		else if (keyboardOwner === input && inset < previous) keyboardOwner = undefined
		previous = inset
	})
	return () => {
		subscription.remove()
		textInputs.delete(input)
		if (keyboardOwner === input) keyboardOwner = undefined
	}
}

/** An enclosing `never` scroll view takes the tap first, as in React Native's capture phase, then `handled`. */
export function useKeyboardShouldPersistTaps(
	own: KeyboardShouldPersistTaps = 'never',
): KeyboardShouldPersistTaps {
	const outer = useContext(KeyboardTapsContext)
	return outer !== undefined && persistence[outer] < persistence[own] ? outer : own
}

function dismissibleTextInput(controller: ViewController): TextInputRef | undefined {
	if (controller.keyboardInset <= 0) return undefined
	for (const input of textInputs) if (input.isFocused) return input
	return keyboardOwner
}

/** The input that owns the software keyboard while it is up: the only time a scroll view tap closes it. */
export function useDismissibleTextInput(): () => TextInputRef | undefined {
	const controller = useRootContext()
	return () => dismissibleTextInput(controller)
}

export function dismissKeyboard(input: TextInputRef) {
	keyboardOwner = undefined
	if (input.isFocused) input.blur()
	else Keyboard.dismiss().catch(() => undefined)
}

/** A touch the scroll view holds ended: unless taps persist `always`, it blurs the focused input (React Native's responder release). */
export function useScrollViewRelease(): () => void {
	const keyboardTaps = useContext(KeyboardTapsContext)
	const dismissibleTextInput = useDismissibleTextInput()
	return () => {
		if (keyboardTaps === undefined || keyboardTaps === 'always') return
		const input = dismissibleTextInput()
		if (input) dismissKeyboard(input)
	}
}

export function isOnTextInput(input: TextInputRef, location: Point): boolean {
	const { width, height } = input.getFrame()
	return location.x >= 0 && location.y >= 0 && location.x <= width && location.y <= height
}
