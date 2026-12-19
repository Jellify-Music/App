import type { NetInfoNativeState } from './NetInfoNativeState'

export type ReachabilityRequest = (
	url: string,
	init: {
		headers: Record<string, string>
		method: 'HEAD'
		cache: 'no-cache'
		signal: AbortSignal
	},
) => Promise<{ status: number }>

interface ReachabilityTimeouts {
	reachabilityLongTimeout: number
	reachabilityShortTimeout: number
	reachabilityRequestTimeout: number
}

const reachabilityUrl = 'https://clients3.google.com/generate_204'

export const createInternetReachability = (
	configuration: ReachabilityTimeouts,
	request: ReachabilityRequest,
	onChange: (isInternetReachable: boolean | null) => void,
) => {
	let isInternetReachable: boolean | null | undefined = undefined
	let cancelCurrentCheck: (() => void) | null = null
	let nextCheck: ReturnType<typeof setTimeout> | null = null

	const setIsInternetReachable = (value: boolean | null) => {
		if (isInternetReachable === value) return
		isInternetReachable = value
		onChange(value)
	}

	const scheduleCheck = (delay: number) => {
		nextCheck = setTimeout(() => {
			cancelCurrentCheck = checkInternetReachability()
		}, delay)
	}

	const checkInternetReachability = (): (() => void) => {
		const controller = new AbortController()
		let requestTimeout: ReturnType<typeof setTimeout> | undefined = undefined
		const timedOut = new Promise<never>((_, reject) => {
			requestTimeout = setTimeout(
				() => reject('timedout'),
				configuration.reachabilityRequestTimeout,
			)
		})
		let cancel = () => {}
		const canceled = new Promise<never>((_, reject) => {
			cancel = () => reject('canceled')
		})

		Promise.race([
			request(reachabilityUrl, {
				headers: {},
				method: 'HEAD',
				cache: 'no-cache',
				signal: controller.signal,
			}),
			timedOut,
			canceled,
		])
			.then((response) => {
				setIsInternetReachable(response.status === 204)
				scheduleCheck(
					isInternetReachable
						? configuration.reachabilityLongTimeout
						: configuration.reachabilityShortTimeout,
				)
			})
			.catch((error: unknown) => {
				controller.abort()
				if (error === 'canceled') return
				setIsInternetReachable(false)
				scheduleCheck(configuration.reachabilityShortTimeout)
			})
			.finally(() => clearTimeout(requestTimeout))

		return cancel
	}

	const cancelPending = () => {
		cancelCurrentCheck?.()
		cancelCurrentCheck = null
		if (nextCheck !== null) clearTimeout(nextCheck)
		nextCheck = null
	}

	const setExpectsConnection = (expectsConnection: boolean) => {
		cancelPending()
		if (expectsConnection) {
			if (!isInternetReachable) setIsInternetReachable(null)
			cancelCurrentCheck = checkInternetReachability()
		} else {
			setIsInternetReachable(false)
		}
	}

	const update = (state: NetInfoNativeState) => {
		if (typeof state.isInternetReachable === 'boolean') {
			setIsInternetReachable(state.isInternetReachable)
		} else {
			setExpectsConnection(state.isConnected)
		}
	}

	return { update, current: () => isInternetReachable, tearDown: cancelPending }
}
