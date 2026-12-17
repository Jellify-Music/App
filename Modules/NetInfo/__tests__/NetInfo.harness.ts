import { Platform } from 'nitro-ui-core'
import { describe, expect, fn, it, waitFor } from 'nitro-ui-harness'
import NetInfo from 'app-netinfo'
import type { NetInfoState } from 'app-netinfo'

const validTypes = [
	'unknown',
	'none',
	'cellular',
	'wifi',
	'bluetooth',
	'ethernet',
	'wimax',
	'vpn',
	'other',
]

describe('NetInfo', () => {
	it('delivers an initial state shaped like @react-native-community/netinfo', async () => {
		const listener = fn((_state: NetInfoState) => {})
		const unsubscribe = NetInfo.addEventListener(listener)
		await waitFor(() => expect(listener).toHaveBeenCalled(), { timeout: 4000 })
		const state = listener.mock.calls[0]![0]
		expect(validTypes).toContain(state.type)
		expect(typeof state.isConnected).toBe('boolean')
		expect([true, false, null]).toContain(state.isInternetReachable)
		unsubscribe()
	})

	it(
		Platform.OS === 'android'
			? 'reports the validated network as reachable in the first event'
			: 'reports null in the first event and the probe result in the follow-up',
		async () => {
			const listener = fn((_state: NetInfoState) => {})
			const unsubscribe = NetInfo.addEventListener(listener)
			await waitFor(() => expect(listener).toHaveBeenCalled(), { timeout: 1000 })
			const first = listener.mock.calls[0]![0]
			expect(first.isConnected).toBe(true)
			if (Platform.OS === 'android') {
				expect(first.isInternetReachable).toBe(true)
				await new Promise((resolve) => setTimeout(resolve, 500))
				for (const [state] of listener.mock.calls)
					expect(state.isInternetReachable).toBe(true)
			} else {
				expect(first.type).toBe('wifi')
				expect(first.isInternetReachable).toBeNull()
				await waitFor(() => expect(listener).toHaveBeenCalledTimes(2), { timeout: 20000 })
				expect(listener.mock.calls[1]![0]).toEqual({ ...first, isInternetReachable: true })
			}
			unsubscribe()
		},
		25000,
	)

	it('reports the connected emulator as reachable', async () => {
		let latest: NetInfoState | undefined
		const unsubscribe = NetInfo.addEventListener((state) => {
			latest = state
		})
		await waitFor(
			() => {
				expect(latest?.isConnected).toBe(true)
				expect(latest?.isInternetReachable).toBe(true)
			},
			{ timeout: 20000 },
		)
		unsubscribe()
	}, 25000)

	it('fetch resolves with a resolved reachability', async () => {
		const state = await NetInfo.fetch()
		expect(state.isConnected).toBe(true)
		expect(state.isInternetReachable).toBe(true)
		expect(state.type).not.toBe('none')
	}, 25000)

	it('gives a late subscriber the latest state and stops after unsubscribe', async () => {
		const first = fn((_state: NetInfoState) => {})
		const second = fn((_state: NetInfoState) => {})
		const unsubscribeFirst = NetInfo.addEventListener(first)
		await waitFor(() => expect(first).toHaveBeenCalled(), { timeout: 4000 })
		const unsubscribeSecond = NetInfo.addEventListener(second)
		expect(second).toHaveBeenCalledTimes(1)
		unsubscribeSecond()
		unsubscribeFirst()
		const calls = first.mock.calls.length
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(first.mock.calls.length).toBe(calls)
	}, 10000)

	it('accepts the configuration upstream applies at load', () => {
		expect(() =>
			NetInfo.configure({
				reachabilityLongTimeout: 60 * 1000,
				reachabilityShortTimeout: 10 * 1000,
				reachabilityRequestTimeout: 30 * 1000,
			}),
		).not.toThrow()
	})
})
