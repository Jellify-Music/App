import type { NetInfoMonitor } from './NetInfoMonitor.nitro'
import type { NetInfoNativeState } from './NetInfoNativeState'
import type { NetInfoStateType } from './NetInfoStateType'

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

export type NetInfoNativeMonitor = Pick<NetInfoMonitor, 'configure' | 'start' | 'stop'>

const defaultConfiguration: NetInfoConfiguration = {
	reachabilityLongTimeout: 60 * 1000,
	reachabilityShortTimeout: 5 * 1000,
	reachabilityRequestTimeout: 15 * 1000,
}

const toState = (native: NetInfoNativeState): NetInfoState => ({
	type: native.type,
	isConnected: native.isConnected,
	isInternetReachable: native.isInternetReachable ?? null,
})

export const createNetInfo = (getMonitor: () => NetInfoNativeMonitor) => {
	const listeners = new Set<NetInfoChangeHandler>()
	let configuration = defaultConfiguration
	let latest: NetInfoState | null = null

	const onNativeState = (native: NetInfoNativeState) => {
		latest = toState(native)
		for (const listener of [...listeners]) listener(latest)
	}

	const configure = (options: Partial<NetInfoConfiguration>) => {
		configuration = { ...configuration, ...options }
	}

	const addEventListener = (listener: NetInfoChangeHandler): NetInfoSubscription => {
		listeners.add(listener)
		if (listeners.size === 1) {
			const monitor = getMonitor()
			monitor.configure(
				configuration.reachabilityLongTimeout,
				configuration.reachabilityShortTimeout,
				configuration.reachabilityRequestTimeout,
			)
			monitor.start(onNativeState)
		} else if (latest) {
			listener(latest)
		}
		return () => {
			if (!listeners.delete(listener) || listeners.size > 0) return
			getMonitor().stop()
			latest = null
		}
	}

	const fetch = (): Promise<NetInfoState> =>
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

	return { configure, addEventListener, fetch }
}
