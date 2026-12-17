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

/** An input that opens the keyboard outside the renderer's views, like a native search field in the tab bar. */
export interface KeyboardInput {
	readonly isFocused: boolean
	blur(): void
}

const textInputs = new Set<TextInputRef>()
const keyboardInputs = new Set<KeyboardInput>()
let keyboardOwner: TextInputRef | undefined

/** A scroll view tap closes the keyboard of a focused native input as it does a text input's. */
export function registerKeyboardInput(input: KeyboardInput) {
	keyboardInputs.add(input)
	return () => {
		keyboardInputs.delete(input)
	}
}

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

function dismissibleTextInput(controller: ViewController): KeyboardInput | undefined {
	if (controller.keyboardInset <= 0) return undefined
	for (const input of textInputs) if (input.isFocused) return input
	for (const input of keyboardInputs) if (input.isFocused) return input
	return keyboardOwner
}

/** The input that owns the software keyboard while it is up: the only time a scroll view tap closes it. */
export function useDismissibleTextInput(): () => KeyboardInput | undefined {
	const controller = useRootContext()
	return () => dismissibleTextInput(controller)
}

export function dismissKeyboard(input: KeyboardInput) {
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

/** Whether the input is a renderer text input, which a tap can land on. */
export function isTextInput(input: KeyboardInput): input is TextInputRef {
	return textInputs.has(input as TextInputRef) || input === keyboardOwner
}

export function isOnTextInput(input: TextInputRef, location: Point): boolean {
	const { width, height } = input.getFrame()
	return location.x >= 0 && location.y >= 0 && location.x <= width && location.y <= height
}
