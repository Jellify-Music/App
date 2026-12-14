import { useEffect, useState } from 'react'
import { TapGestureRecognizer, View } from 'nitro-ui-renderer'
import Icon, { type MaterialDesignIconsIconName } from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import type { ToastConfig, ToastProps } from '../../components/Toast/types'
import type { ThemeValues } from '../../theme/resolve'
import { applyHapticFeedback } from '../../utils/haptics'
import { supportedShadow } from '../../utils/shadows'
import { guarded } from '../../utils/logging/globalErrorHandler'

const TOAST_HEIGHT = 60
const TOAST_RADIUS = 6
const ACCENT_WIDTH = 5

interface JellifyToastProps extends ToastProps {
	theme: ThemeValues
	icon: MaterialDesignIconsIconName
	accent: 'success' | 'secondary' | 'danger'
}

/**
 * Renders a toast card with Jellify styling and a leading Material Design icon
 * @param props The toast's text and press handler, the current theme, the icon to show beside
 * the text and the theme colour of the leading border and icon
 */
function JellifyToast({ theme, icon, accent, text1, text2, onPress }: JellifyToastProps) {
	let press: TapGestureRecognizer[] | undefined
	if (onPress) {
		const tap = guarded(new TapGestureRecognizer())
		tap.onTap = onPress
		press = [tap]
	}

	return (
		<View
			layout={{ height: TOAST_HEIGHT, flexDirection: 'row' }}
			style={{
				background: theme[accent],
				cornerRadius: TOAST_RADIUS,
				boxShadow: supportedShadow([
					{ offsetX: 0, offsetY: 0, blurRadius: 6, color: 0x00000026 },
				]),
			}}>
			<View
				layout={{ flex: 1, flexDirection: 'row', marginLeft: ACCENT_WIDTH }}
				style={{
					background: theme.background,
					cornerRadius: TOAST_RADIUS,
					maskedCorners: ['topRight', 'bottomRight'],
				}}
				gestureRecognizers={press}>
				<View
					layout={{
						paddingLeft: 13,
						alignItems: 'center',
						justifyContent: 'center',
					}}>
					<Icon name={icon} size={24} color={accent} />
				</View>
				<View
					layout={{
						flex: 1,
						justifyContent: 'center',
						paddingLeft: 12,
						paddingRight: 15,
					}}>
					{text1 ? (
						<JText
							fontSize={14}
							fontWeight={600}
							color={theme.color}
							letterSpacing={undefined}
							numberOfLines={1}>
							{text1}
						</JText>
					) : null}
					{text2 ? (
						<JText
							fontSize={12}
							fontWeight={600}
							color={theme.neutral}
							letterSpacing={undefined}
							numberOfLines={1}
							layout={{ marginTop: 2 }}>
							{text2}
						</JText>
					) : null}
				</View>
			</View>
		</View>
	)
}

/**
 * Renders an error toast that, when tapped, runs its onPress (i.e. copying the error
 * to the clipboard), gives haptic feedback, and swaps its icon to a clipboard check
 * @param props The props passed to the toast, plus the current theme
 */
function ErrorToast({ theme, ...props }: ToastProps & { theme: ThemeValues }) {
	const [copied, setCopied] = useState(false)

	useEffect(() => setCopied(false), [props.text1, props.text2])

	const onPress = props.onPress
		? () => {
				props.onPress?.()
				applyHapticFeedback('info')
				setCopied(true)
			}
		: undefined

	return (
		<JellifyToast
			{...props}
			onPress={onPress}
			theme={theme}
			icon={copied ? 'clipboard-check' : 'alert'}
			accent='danger'
		/>
	)
}

/**
 * Configures the toast for the Jellify app
 * @param theme The current theme
 * @returns The {@link ToastConfig} for the Jellify app
 */
const JellifyToastConfig: (theme: ThemeValues) => ToastConfig = (theme) => ({
	success: (props) => <JellifyToast {...props} theme={theme} icon='check' accent='success' />,
	info: (props) => (
		<JellifyToast {...props} theme={theme} icon='information' accent='secondary' />
	),
	error: (props) => <ErrorToast {...props} theme={theme} />,
})

export default JellifyToastConfig
