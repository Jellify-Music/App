import type { ReactNode, Ref } from 'react'
import type { ColorValue, TextInputProps, TextInputRef } from 'nitro-ui-renderer'

/**
 * Props for the custom Input component.
 */
export type InputProps = Pick<
	TextInputProps,
	| 'placeholder'
	| 'secureTextEntry'
	| 'autoCapitalize'
	| 'autoCorrect'
	| 'returnKeyType'
	| 'clearButtonMode'
	| 'onSubmitEditing'
	| 'autoComplete'
	| 'textContentType'
	| 'importantForAutofill'
> & {
	/**
	 * A ref to the underlying native text input.
	 */
	ref?: Ref<TextInputRef>

	/**
	 * The title displayed above the input field.
	 */
	title?: string | undefined

	/**
	 * The testID used for testing purposes.
	 */
	testID?: string | undefined

	/**
	 * The text shown when the input mounts and, when set, the text it follows.
	 */
	value?: string | undefined

	onChangeText?: ((text: string) => void) | undefined

	flex?: number | undefined

	style?: { backgroundColor?: ColorValue | undefined; color?: ColorValue | undefined } | undefined

	/**
	 * Focuses the input when it mounts.
	 */
	autoFocus?: boolean | undefined

	/**
	 * The element displayed before the input field.
	 */
	prependElement?: ReactNode

	/**
	 * The element displayed after the input field.
	 */
	appendElement?: ReactNode
}
