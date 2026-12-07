import { useEffect, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { Clipboard } from 'nitro-ui-clipboard'
import { useTranslation } from 'react-i18next'
import useAuthenticateWithQuickConnect, {
	useInitiateQuickConnect,
} from '../../api/mutations/quickconnect'
import useGetQuickConnectState from '../../api/queries/quickconnect'
import type { NativeStackNavigationProp } from '../../screens/types'
import type LoginStackParamList from '../../screens/Login/types'
import Toast from '../Toast/toast-ref'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import Button from '../Global/utils/button'
import { applyOpacity, useAnimatedValue, useBoundRef } from '../Global/utils/Animated'
import AnimatedJellifyLogo from '../Branding/animated-logo'
import { BUTTON_PRESS_STYLES, ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import { applyHapticFeedback } from '../../utils/haptics'
import { usePressable } from '../../theme/pressable'
import { lineBoxMetrics, spaceTokens } from '../../theme/tokens'

const titleMetrics = lineBoxMetrics(28, 34)

export function useCopyCode(code: string) {
	const { t } = useTranslation()

	const [copyIconName, setCopyIconName] =
		useState<MaterialDesignIconsIconName>('clipboard-outline')

	const onCodePress = () => {
		applyHapticFeedback('info')
		Clipboard.setString(code)
		setCopyIconName('check')
		Toast.show({
			type: 'info',
			text1: t('login.copiedToClipboard'),
		})
		setTimeout(() => setCopyIconName('clipboard-outline'), 1500)
	}

	return { copyIconName, onCodePress }
}

function QuickConnectDisplay({
	secret,
	code,
	onExpired,
}: {
	secret: string
	code: string
	onExpired: () => void
}) {
	const { mutate: authenticate, isPending: isAuthenticating } = useAuthenticateWithQuickConnect()

	const {
		data: quickConnectData,
		error: quickConnectError,
		refetch: refetchQuickConnectData,
	} = useGetQuickConnectState(secret)

	const { copyIconName, onCodePress } = useCopyCode(code)

	const pressable = usePressable({ onPress: onCodePress, scale: BUTTON_PRESS_STYLES.press })

	useEffect(() => {
		if (quickConnectData?.data.Authenticated && secret) {
			authenticate(secret)
		}
	}, [quickConnectData?.data.Authenticated, secret, authenticate])

	useEffect(() => {
		if (quickConnectError) {
			onExpired()
		}
	}, [quickConnectError, onExpired])

	useEffect(() => {
		if (quickConnectData?.data.Authenticated) return

		const interval = setInterval(() => {
			refetchQuickConnectData()
		}, 5000)

		return () => clearInterval(interval)
	}, [secret, quickConnectData?.data.Authenticated, refetchQuickConnectData])

	return (
		<View
			layout={{
				flex: 1,
				gap: spaceTokens['4'],
				justifyContent: 'center',
			}}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'center',
					flexShrink: 1,
					gap: spaceTokens['1'],
				}}
				gestureRecognizers={pressable}>
				<Icon size='7' name={copyIconName} color='primary' />

				<JText fontSize={20} {...lineBoxMetrics(20, 24)} fontWeight={600} color='primary'>
					{code}
				</JText>
			</View>
			{isAuthenticating ? (
				<Spinner color='primary' />
			) : (
				<View layout={{ width: spaceTokens['4'], height: spaceTokens['4'] }} />
			)}
		</View>
	)
}

export default function QuickConnectInitiator() {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<LoginStackParamList>>()

	const {
		isPending: isInitiating,
		mutate: initiateQuickConnect,
		reset: resetInitiateQuickConnect,
		data: quickConnectData,
	} = useInitiateQuickConnect()

	const beginQuickConnect = () => {
		resetInitiateQuickConnect()
		initiateQuickConnect()
	}

	useEffect(() => {
		beginQuickConnect()
	}, [])

	const reducedMotion = useReducedMotion()
	const headerOpacity = useAnimatedValue(reducedMotion ? 1 : 0)
	const headerRef = useBoundRef(headerOpacity, applyOpacity)

	useEffect(() => {
		if (reducedMotion) return
		headerOpacity.spring(1)
		return () => headerOpacity.cancel()
	}, [headerOpacity, reducedMotion])

	return (
		<View layout={{ flex: 1 }}>
			<View layout={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
				<Button
					icon={<Icon name='chevron-left' size='7' />}
					onPress={() => {
						navigation.navigate('ServerAuthentication', undefined, {
							merge: true,
							pop: true,
						})
					}}
					borderColor='transparent'
					opacity={ICON_PRESS_STYLES.press}>
					{t('login.signInManually')}
				</Button>
			</View>

			<View
				layout={{
					flex: 1,
					marginHorizontal: spaceTokens['4'],
					gap: spaceTokens['3'],
					justifyContent: 'center',
				}}>
				<AnimatedJellifyLogo rotateColor />
				<View
					ref={headerRef}
					layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
					<JText
						fontSize={28}
						lineHeight={titleMetrics.lineHeight}
						layout={{ ...titleMetrics.layout, marginHorizontal: spaceTokens['2'] }}
						fontWeight={800}
						textAlign='center'
						testID='quick_connect_title'>
						{t('login.quickConnect')}
					</JText>

					<JText
						fontSize={22}
						{...lineBoxMetrics(22, 26)}
						fontWeight={600}
						textAlign='center'>
						{t('login.quickConnectHint')}
					</JText>
				</View>

				<View layout={{ flex: 2, justifyContent: 'center', gap: spaceTokens['4'] }}>
					{isInitiating ? (
						<Spinner color='primary' />
					) : quickConnectData?.data.Secret && quickConnectData?.data.Code ? (
						<QuickConnectDisplay
							secret={quickConnectData.data.Secret}
							code={quickConnectData.data.Code}
							onExpired={beginQuickConnect}
						/>
					) : (
						<Button onPress={beginQuickConnect}>{t('common.retry')}</Button>
					)}
				</View>
			</View>
		</View>
	)
}
