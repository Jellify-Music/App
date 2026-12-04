import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import NetInfo from 'app-netinfo'
import { useNetworkStatus } from '../../stores/network'
import { backgroundColorClass } from '../../theme/classes'
import { sizeTokens } from '../../theme/tokens'
import JText from '../Global/components/text'
import { AnimatedValue, applyOpacity } from '../Global/utils/Animated'
import { createNetworkStatusHandler } from './network-status-handler'
import { networkStatusTypes } from './network-status-types'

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

const InternetConnectionWatcher = () => {
	const { t } = useTranslation()

	const lastNetworkStatus = useRef<networkStatusTypes | null>(networkStatusTypes.ONLINE)
	const [networkStatus, setNetworkStatus] = useNetworkStatus()

	const opacity = useRef<AnimatedValue | null>(null)
	opacity.current ??= new AnimatedValue(0)
	const [bannerHeight, setBannerHeight] = useState(0)
	const currentHeight = useRef(0)
	const frame = useRef<number | undefined>(undefined)

	const bindOpacity = useCallback(
		(view: ViewSpec | null) => (view ? opacity.current?.bind(view, applyOpacity) : undefined),
		[],
	)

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
		animateHeight(sizeTokens['8'])
		opacity.current?.timing(1, { duration: BANNER_FADE_IN_MS })
	}

	const animateBannerOut = () => {
		animateHeight(0)
		opacity.current?.timing(0, { duration: BANNER_FADE_OUT_MS })
	}

	useEffect(() => {
		lastNetworkStatus.current = networkStatus
	}, [networkStatus])

	useEffect(() => {
		if (networkStatus === networkStatusTypes.DISCONNECTED) {
			animateBannerIn()
		} else if (networkStatus === networkStatusTypes.ONLINE) {
			animateBannerIn()
			setTimeout(() => {
				animateBannerOut()
			}, 2800)
		} else if (networkStatus === null) {
			animateBannerOut()
		}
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

	return (
		<View ref={bindOpacity} layout={{ overflow: 'hidden', height: bannerHeight }}>
			<View
				className={
					backgroundColorClass[
						networkStatus === networkStatusTypes.ONLINE ? 'success' : 'warning'
					]
				}
				layout={{ height: sizeTokens['1-5'], justifyContent: 'center' }}>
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
