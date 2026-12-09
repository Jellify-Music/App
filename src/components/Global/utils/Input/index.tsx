import { useLayoutEffect, useRef } from 'react'
import { TextInput, View, useRootContext, type TextInputRef } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { useTranslation } from 'react-i18next'
import useFont from '../../../../hooks/use-font'
import { usePressable } from '../../../../theme/pressable'
import { registerTextInput } from '../../../../theme/keyboard-taps'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../../../theme/tokens'
import { getFontSize } from '../../../../theme/helpers'
import { useTheme } from '../../../../theme/ThemeProvider'
import Icon from '../../components/icon'
import JText from '../../components/text'
import type { InputProps } from './types'
import useControlledText from './use-controlled-text'

/**
 * On Android, `clearButtonMode` is iOS-only and produces no UI. We render a
 * manual clear button so Android users can wipe the input in one tap. iOS keeps
 * using the native control.
 *
 * Tracked by https://github.com/Jellify-Music/App/issues/652
 */
export default function Input(props: InputProps): React.JSX.Element {
	const { t } = useTranslation()
	const theme = useTheme()

	const {
		prependElement,
		appendElement,
		value,
		onChangeText,
		clearButtonMode,
		testID,
		title,
		flex,
		fontSize,
		fontWeight,
		marginHorizontal,
		style,
		autoFocus,
		ref,
		...inputProps
	} = props

	const input = useRef<TextInputRef | null>(null)

	const attach = (node: TextInputRef | null) => {
		input.current = node
		if (typeof ref === 'function') ref(node)
		else if (ref) ref.current = node
	}

	const handleTextChanged = useControlledText(value, input, onChangeText)

	const controller = useRootContext()

	useLayoutEffect(() => {
		const node = input.current
		const unregister = node ? registerTextInput(node, controller) : undefined
		return () => {
			unregister?.()
			if (node?.isFocused) node.blur()
		}
	}, [controller])

	const showAndroidClearButton =
		Platform.OS === 'android' &&
		!appendElement &&
		typeof value === 'string' &&
		value.length > 0 &&
		!!onChangeText

	/**
	 * Default `clearButtonMode` to `'always'` for the iOS native control, but
	 * let callers override (e.g. `'while-editing'`, `'never'`). When the caller
	 * has supplied an `appendElement` we default to `'never'` so iOS users
	 * don't see a double trailing control (native X + caller's element).
	 */
	const resolvedClearButtonMode = clearButtonMode ?? (appendElement ? 'never' : 'always')

	/**
	 * Derive the clear button's testID from the parent input so multiple Inputs
	 * on the same screen each get a unique selector for Maestro / E2E tests.
	 */
	const clearButtonTestID = testID ? `${testID}-clear` : 'input-clear-button'

	const inputFontSize = getFontSize(fontSize ?? '3')

	const inputFont = useFont(fontWeight ?? '4')

	const clear = usePressable({ onPress: () => onChangeText?.('') })

	return (
		<View layout={{ flex }}>
			{title && (
				<JText
					fontSize='4'
					{...sizableTextMetrics('4', { flexShrink: 1 })}
					fontWeight='6'
					color='borderColor'>
					{title}
				</JText>
			)}
			<View layout={{ flexDirection: 'row', alignItems: 'flex-start', flexGrow: 1 }}>
				{prependElement && (
					<View
						layout={{
							flexShrink: 1,
							alignItems: 'center',
							justifyContent: 'center',
							paddingRight: spaceTokens['2'],
						}}>
						{prependElement}
					</View>
				)}

				<TextInput
					{...inputProps}
					ref={attach}
					defaultValue={value}
					onTextChanged={(change) => handleTextChanged(change.text)}
					testID={testID}
					clearButtonMode={resolvedClearButtonMode}
					color={style?.color ?? theme.color}
					fontSize={inputFontSize}
					font={inputFont}
					layout={{
						flexGrow: 1,
						marginHorizontal: marginHorizontal
							? spaceTokens[marginHorizontal]
							: undefined,
						// iOS UITextField content is 21.7 pt for 16 pt Figtree where RN's is 19.2 (#281)
						height:
							Platform.OS === 'ios'
								? 2 + spaceTokens['2'] * 2 + inputFontSize * 1.2
								: undefined,
						borderWidth: 1,
						paddingHorizontal: spaceTokens['4'],
						paddingVertical: spaceTokens['2'],
					}}
					style={{
						background: style?.backgroundColor ?? theme.background,
						borderColor: theme.borderColor,
						cornerRadius: radiusTokens['2'],
					}}
				/>

				{appendElement && (
					<View
						layout={{
							alignItems: 'center',
							justifyContent: 'center',
							paddingLeft: spaceTokens['2'],
						}}>
						{appendElement}
					</View>
				)}

				{showAndroidClearButton && (
					<View
						accessibilityLabel={t('input.clear')}
						testID={clearButtonTestID}
						layout={{
							alignItems: 'center',
							justifyContent: 'center',
							paddingLeft: spaceTokens['2'],
						}}
						gestureRecognizers={clear}>
						<Icon size='7' name='close-circle' color='neutral' />
					</View>
				)}
			</View>
		</View>
	)
}
