import { describe, expect, it, mock } from 'bun:test'
import { createNetInfo, type NetInfoNativeMonitor } from '../src/createNetInfo'
import type { NetInfoNativeState } from '../src/NetInfoNativeState'

const createMonitor = () => {
	let emit: (state: NetInfoNativeState) => void = () => {}
	const monitor: NetInfoNativeMonitor = {
		configure: mock(),
		start: mock((listener: (state: NetInfoNativeState) => void) => {
			emit = listener
		}),
		stop: mock(),
	}
	return { monitor, emit: (state: NetInfoNativeState) => emit(state) }
}

const wifi: NetInfoNativeState = { type: 'wifi', isConnected: true, isInternetReachable: true }
const unknownReachability: NetInfoNativeState = {
	type: 'wifi',
	isConnected: true,
	isInternetReachable: undefined,
}
const offline: NetInfoNativeState = {
	type: 'none',
	isConnected: false,
	isInternetReachable: false,
}

describe('createNetInfo', () => {
	it('maps an unresolved reachability to null', () => {
		const { monitor, emit } = createMonitor()
		const netInfo = createNetInfo(() => monitor)
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(unknownReachability)
		expect(listener).toHaveBeenCalledWith({
			type: 'wifi',
			isConnected: true,
			isInternetReachable: null,
		})
	})

	it('starts the monitor once with the configuration and stops after the last unsubscribe', () => {
		const { monitor } = createMonitor()
		const netInfo = createNetInfo(() => monitor)
		netInfo.configure({ reachabilityLongTimeout: 1, reachabilityShortTimeout: 2 })
		const stopA = netInfo.addEventListener(() => {})
		const stopB = netInfo.addEventListener(() => {})
		expect(monitor.start).toHaveBeenCalledTimes(1)
		expect(monitor.configure).toHaveBeenCalledWith(1, 2, 15000)
		stopA()
		expect(monitor.stop).not.toHaveBeenCalled()
		stopB()
		stopB()
		expect(monitor.stop).toHaveBeenCalledTimes(1)
	})

	it('replays the latest state to late subscribers', () => {
		const { monitor, emit } = createMonitor()
		const netInfo = createNetInfo(() => monitor)
		netInfo.addEventListener(() => {})
		emit(offline)
		const late = mock()
		netInfo.addEventListener(late)
		expect(late).toHaveBeenCalledWith({
			type: 'none',
			isConnected: false,
			isInternetReachable: false,
		})
	})

	it('fetch waits for a resolved reachability and then unsubscribes', async () => {
		const { monitor, emit } = createMonitor()
		const netInfo = createNetInfo(() => monitor)
		const result = netInfo.fetch()
		emit(unknownReachability)
		emit(wifi)
		expect(await result).toEqual({ type: 'wifi', isConnected: true, isInternetReachable: true })
		expect(monitor.stop).toHaveBeenCalledTimes(1)
	})
})
