import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test'
import { createNetworkStatusHandler } from '../../Network/network-status-handler'
import { networkStatusTypes } from '../../Network/network-status-types'

const setup = (isAndroid: boolean) => {
	let status: networkStatusTypes | null = networkStatusTypes.ONLINE
	const history: (networkStatusTypes | null)[] = []
	const handler = createNetworkStatusHandler({
		isAndroid,
		getLastStatus: () => status,
		setNetworkStatus: (next) => {
			history.push(next)
			status = next
		},
	})
	return { handler, history, setStatus: (next: networkStatusTypes | null) => (status = next) }
}

describe('createNetworkStatusHandler', () => {
	beforeEach(() => jest.useFakeTimers())
	afterEach(() => jest.useRealTimers())

	test('disconnect, reconnect, then null after 3 s', () => {
		const { handler, history } = setup(false)
		handler({ isConnected: false, isInternetReachable: false })
		handler({ isConnected: true, isInternetReachable: true })
		expect(history).toEqual([networkStatusTypes.DISCONNECTED, networkStatusTypes.ONLINE])
		jest.advanceTimersByTime(2999)
		expect(history).toHaveLength(2)
		jest.advanceTimersByTime(1)
		expect(history).toEqual([networkStatusTypes.DISCONNECTED, networkStatusTypes.ONLINE, null])
	})

	test('connected at start leaves the status untouched', () => {
		const { handler, history } = setup(false)
		handler({ isConnected: true, isInternetReachable: null })
		expect(history).toEqual([])
	})

	test('a new disconnect before the timer fires keeps DISCONNECTED', () => {
		const { handler, history } = setup(false)
		handler({ isConnected: false, isInternetReachable: false })
		handler({ isConnected: true, isInternetReachable: true })
		handler({ isConnected: false, isInternetReachable: false })
		jest.advanceTimersByTime(3000)
		expect(history).toEqual([
			networkStatusTypes.DISCONNECTED,
			networkStatusTypes.ONLINE,
			networkStatusTypes.DISCONNECTED,
		])
	})

	test('android requires isInternetReachable', () => {
		const { handler, history } = setup(true)
		handler({ isConnected: true, isInternetReachable: null })
		expect(history).toEqual([networkStatusTypes.DISCONNECTED])
	})

	test('ios only checks isConnected', () => {
		const { handler, history } = setup(false)
		handler({ isConnected: true, isInternetReachable: null })
		expect(history).toEqual([])
		handler({ isConnected: true, isInternetReachable: false })
		expect(history).toEqual([])
	})
})
