import { useEffect, useRef, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { type ViewSpec } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import NetInfo from 'app-netinfo'
import { useNetworkStatus } from '../../stores/network'
import JText from '../Global/components/text'
import { applyOpacity, useAnimatedValue } from '../Global/utils/Animated'
import { createNetworkStatusHandler } from './network-status-handler'
import { networkStatusTypes } from './network-status-types'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

export { networkStatusTypes }

// Reduce the frequency of Android ConnectivityManager.registerNetworkCallbacks
// to avoid a TooManyRequestsException.
NetInfo.configure({
	reachabilityLongTimeout: 60 * 1000, // 60 s (default 10 s)
	reachabilityShortTimeout: 10 * 1000, // 10 s (default 1 s)
	reachabilityRequestTimeout: 30 * 1000, // 30 s (default 15 s)
})

const isAndroid = Platform.OS === 'android'

const BANNER_HEIGHT_MS = 300
const BANNER_FADE_IN_MS = 300
const BANNER_FADE_OUT_MS = 200

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3

/**
 * Keeps the network store in step with NetInfo. Mount once: every banner reads the store.
 */
export function useNetworkWatcher() {
	const [networkStatus, setNetworkStatus] = useNetworkStatus()
	const lastNetworkStatus = useRef<networkStatusTypes | null>(networkStatusTypes.ONLINE)

	useEffect(() => {
		lastNetworkStatus.current = networkStatus
	}, [networkStatus])

	useEffect(() => {
		const networkWatcherListener = NetInfo.addEventListener(
			createNetworkStatusHandler({
				isAndroid,
				getLastStatus: () => lastNetworkStatus.current,
				setNetworkStatus,
			}),
		)
		return () => {
			networkWatcherListener()
		}
	}, [])
}

/** Opens to say the app is offline, or briefly that it's back online. */
const InternetConnectionWatcher = () => {
	const { t } = useTranslation()

	const [networkStatus] = useNetworkStatus()

	const opacity = useAnimatedValue(0)
	const [bannerHeight, setBannerHeight] = useState(0)
	const currentHeight = useRef(0)
	const frame = useRef<number | undefined>(undefined)

	const bindOpacity = (view: ViewSpec | null) =>
		view ? opacity.bind(view, applyOpacity) : undefined

	useEffect(
		() => () => {
			if (frame.current !== undefined) cancelAnimationFrame(frame.current)
		},
		[],
	)

	// NitroUI cannot animate layout height yet: https://github.com/margelo/nitro-ui/issues/1047
	const animateHeight = (to: number) => {
		if (frame.current !== undefined) cancelAnimationFrame(frame.current)
		const from = currentHeight.current
		const startedAt = Date.now()
		const step = () => {
			const progress = Math.min((Date.now() - startedAt) / BANNER_HEIGHT_MS, 1)
			currentHeight.current = from + (to - from) * easeOutCubic(progress)
			setBannerHeight(currentHeight.current)
			frame.current = progress < 1 ? requestAnimationFrame(step) : undefined
		}
		frame.current = requestAnimationFrame(step)
	}

	const animateBannerIn = () => {
		animateHeight(22)
		opacity.timing(1, { duration: BANNER_FADE_IN_MS })
	}

	const animateBannerOut = () => {
		animateHeight(0)
		opacity.timing(0, { duration: BANNER_FADE_OUT_MS })
	}

	useEffect(() => {
		if (networkStatus === networkStatusTypes.DISCONNECTED) {
			animateBannerIn()
		} else if (networkStatus === networkStatusTypes.ONLINE) {
			animateBannerIn()
			const hide = setTimeout(animateBannerOut, 2800)
			return () => clearTimeout(hide)
		} else if (networkStatus === null) {
			animateBannerOut()
		}
	}, [networkStatus])

	return (
		<View ref={bindOpacity} layout={{ overflow: 'hidden', height: bannerHeight }}>
			<View
				style={themed.background(
					networkStatus === networkStatusTypes.ONLINE ? 'success' : 'warning',
				)}
				layout={{ height: 24, justifyContent: 'center' }}>
				<JText fontSize='2' fontWeight='6' textAlign='center' color='background'>
					{networkStatus === networkStatusTypes.ONLINE
						? t('network.backOnline')
						: t('network.offline')}
				</JText>
			</View>
		</View>
	)
}

export default InternetConnectionWatcher
