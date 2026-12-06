import type { NetInfoMonitor } from './NetInfoMonitor.nitro'
import type { NetInfoNativeState } from './NetInfoNativeState'
import type { NetInfoStateType } from './NetInfoStateType'
import { createInternetReachability, type ReachabilityRequest } from './internetReachability'

export interface NetInfoState {
	type: NetInfoStateType
	isConnected: boolean | null
	isInternetReachable: boolean | null
}

export type NetInfoChangeHandler = (state: NetInfoState) => void
export type NetInfoSubscription = () => void

export interface NetInfoConfiguration {
	reachabilityLongTimeout: number
	reachabilityShortTimeout: number
	reachabilityRequestTimeout: number
}

export type NetInfoNativeMonitor = Pick<NetInfoMonitor, 'start' | 'stop'>

const defaultConfiguration: NetInfoConfiguration = {
	reachabilityLongTimeout: 60 * 1000,
	reachabilityShortTimeout: 5 * 1000,
	reachabilityRequestTimeout: 15 * 1000,
}

export const createNetInfo = (
	getMonitor: () => NetInfoNativeMonitor,
	request: ReachabilityRequest = (url, init) => fetch(url, init),
) => {
	const listeners = new Set<NetInfoChangeHandler>()
	let configuration = defaultConfiguration
	let latest: NetInfoState | null = null
	let reachability: ReturnType<typeof createInternetReachability> | null = null

	const emit = (state: NetInfoState) => {
		latest = state
		for (const listener of [...listeners]) listener(state)
	}

	const onReachabilityChange = (isInternetReachable: boolean | null) => {
		if (latest) emit({ ...latest, isInternetReachable })
	}

	const onNativeState = (native: NetInfoNativeState) => {
		reachability?.update(native)
		emit({
			type: native.type,
			isConnected: native.isConnected,
			isInternetReachable: native.isInternetReachable ?? reachability?.current() ?? null,
		})
	}

	const configure = (options: Partial<NetInfoConfiguration>) => {
		configuration = { ...configuration, ...options }
	}

	const addEventListener = (listener: NetInfoChangeHandler): NetInfoSubscription => {
		listeners.add(listener)
		if (listeners.size === 1) {
			reachability = createInternetReachability(configuration, request, onReachabilityChange)
			getMonitor().start(onNativeState)
		} else if (latest) {
			listener(latest)
		}
		return () => {
			if (!listeners.delete(listener) || listeners.size > 0) return
			getMonitor().stop()
			reachability?.tearDown()
			reachability = null
			latest = null
		}
	}

	const fetchState = (): Promise<NetInfoState> =>
		new Promise((resolve) => {
			let settled = false
			let unsubscribe: NetInfoSubscription | undefined = undefined
			unsubscribe = addEventListener((state) => {
				if (settled || state.isInternetReachable === null) return
				settled = true
				resolve(state)
				unsubscribe?.()
			})
			if (settled) unsubscribe()
		})

	return { configure, addEventListener, fetch: fetchState }
}
