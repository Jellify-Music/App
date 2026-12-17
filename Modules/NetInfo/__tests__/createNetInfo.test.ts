import { describe, expect, it, mock } from 'bun:test'
import { createNetInfo, type NetInfoNativeMonitor } from '../src/createNetInfo'
import type { ReachabilityRequest } from '../src/internetReachability'
import type { NetInfoNativeState } from '../src/NetInfoNativeState'

const createMonitor = () => {
	let emit: (state: NetInfoNativeState) => void = () => {}
	const monitor: NetInfoNativeMonitor = {
		start: mock((listener: (state: NetInfoNativeState) => void) => {
			emit = listener
		}),
		stop: mock(),
	}
	return { monitor, emit: (state: NetInfoNativeState) => emit(state) }
}

const respond = (status: number) => mock<ReachabilityRequest>(() => Promise.resolve({ status }))
const pending = () => mock<ReachabilityRequest>(() => new Promise(() => {}))
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const waitFor = async (done: () => boolean) => {
	for (let i = 0; i < 100 && !done(); i++) await sleep(10)
}

const wifi: NetInfoNativeState = { type: 'wifi', isConnected: true, isInternetReachable: true }
const wifiUnvalidated: NetInfoNativeState = {
	type: 'wifi',
	isConnected: true,
	isInternetReachable: false,
}
const pathConnected: NetInfoNativeState = {
	type: 'wifi',
	isConnected: true,
	isInternetReachable: undefined,
}
const pathOffline: NetInfoNativeState = {
	type: 'none',
	isConnected: false,
	isInternetReachable: undefined,
}
const offline: NetInfoNativeState = {
	type: 'none',
	isConnected: false,
	isInternetReachable: false,
}

describe('createNetInfo', () => {
	it('passes a native reachability through without probing', () => {
		const { monitor, emit } = createMonitor()
		const request = pending()
		const netInfo = createNetInfo(() => monitor, request)
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(wifi)
		expect(listener.mock.calls).toEqual([
			[{ type: 'wifi', isConnected: true, isInternetReachable: true }],
		])
		expect(request).not.toHaveBeenCalled()
	})

	it('emits the new reachability on the previous state before a native change', () => {
		const { monitor, emit } = createMonitor()
		const netInfo = createNetInfo(() => monitor, pending())
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(wifi)
		emit(offline)
		emit(wifiUnvalidated)
		expect(listener.mock.calls.slice(1)).toEqual([
			[{ type: 'wifi', isConnected: true, isInternetReachable: false }],
			[{ type: 'none', isConnected: false, isInternetReachable: false }],
			[{ type: 'wifi', isConnected: true, isInternetReachable: false }],
		])
	})

	it('reports null until the probe answers, then the probe result', async () => {
		const { monitor, emit } = createMonitor()
		const request = respond(204)
		const netInfo = createNetInfo(() => monitor, request)
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(pathConnected)
		expect(listener.mock.calls).toEqual([
			[{ type: 'wifi', isConnected: true, isInternetReachable: null }],
		])
		expect(request.mock.calls[0]![0]).toBe('https://clients3.google.com/generate_204')
		expect(request.mock.calls[0]![1]).toMatchObject({
			method: 'HEAD',
			headers: {},
			cache: 'no-cache',
		})
		await sleep(0)
		expect(listener.mock.calls[1]).toEqual([
			{ type: 'wifi', isConnected: true, isInternetReachable: true },
		])
	})

	it('reports false when the probe does not answer 204 and retries after the short timeout', async () => {
		const { monitor, emit } = createMonitor()
		const request = respond(200)
		const netInfo = createNetInfo(() => monitor, request)
		netInfo.configure({ reachabilityShortTimeout: 20, reachabilityLongTimeout: 60_000 })
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(pathConnected)
		await sleep(0)
		expect(listener.mock.calls[1]).toEqual([
			{ type: 'wifi', isConnected: true, isInternetReachable: false },
		])
		await waitFor(() => request.mock.calls.length >= 2)
		expect(request).toHaveBeenCalledTimes(2)
	})

	it('reports false when the probe times out', async () => {
		const { monitor, emit } = createMonitor()
		const request = pending()
		const netInfo = createNetInfo(() => monitor, request)
		netInfo.configure({ reachabilityRequestTimeout: 10, reachabilityShortTimeout: 60_000 })
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(pathConnected)
		await waitFor(() => listener.mock.calls.length >= 2)
		expect(listener.mock.calls[1]).toEqual([
			{ type: 'wifi', isConnected: true, isInternetReachable: false },
		])
		expect(request.mock.calls[0]![1].signal.aborted).toBe(true)
	})

	it('reports false without probing when the path is disconnected', () => {
		const { monitor, emit } = createMonitor()
		const request = respond(204)
		const netInfo = createNetInfo(() => monitor, request)
		const listener = mock()
		netInfo.addEventListener(listener)
		emit(pathOffline)
		expect(listener.mock.calls).toEqual([
			[{ type: 'none', isConnected: false, isInternetReachable: false }],
		])
		expect(request).not.toHaveBeenCalled()
	})

	it('stops probing after the last unsubscribe', async () => {
		const { monitor, emit } = createMonitor()
		const request = respond(204)
		const netInfo = createNetInfo(() => monitor, request)
		netInfo.configure({ reachabilityLongTimeout: 10 })
		const unsubscribe = netInfo.addEventListener(() => {})
		emit(pathConnected)
		await sleep(0)
		unsubscribe()
		await sleep(30)
		expect(request).toHaveBeenCalledTimes(1)
	})

	it('starts the monitor once and stops after the last unsubscribe', () => {
		const { monitor } = createMonitor()
		const netInfo = createNetInfo(() => monitor, pending())
		const stopA = netInfo.addEventListener(() => {})
		const stopB = netInfo.addEventListener(() => {})
		expect(monitor.start).toHaveBeenCalledTimes(1)
		stopA()
		expect(monitor.stop).not.toHaveBeenCalled()
		stopB()
		stopB()
		expect(monitor.stop).toHaveBeenCalledTimes(1)
	})

	it('replays the latest state to late subscribers', () => {
		const { monitor, emit } = createMonitor()
		const netInfo = createNetInfo(() => monitor, pending())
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
		const netInfo = createNetInfo(() => monitor, respond(204))
		const result = netInfo.fetch()
		emit(pathConnected)
		expect(await result).toEqual({ type: 'wifi', isConnected: true, isInternetReachable: true })
		expect(monitor.stop).toHaveBeenCalledTimes(1)
	})
})
