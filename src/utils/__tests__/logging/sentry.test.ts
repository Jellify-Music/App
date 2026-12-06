import { afterAll, beforeAll, describe, expect, it, mock } from 'bun:test'

mock.module('../../../configs/config', () => ({
	GLITCHTIP_DSN: 'https://publickey@glitchtip.invalid/1',
	IS_MAESTRO_BUILD: false,
}))

Object.assign(globalThis, { __DEV__: false })
console.error = () => {}
console.warn = () => {}

const requests: { url: string; body: string }[] = []
const originalFetch = globalThis.fetch

beforeAll(() => {
	globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
		requests.push({ url: String(url), body: String(init?.body ?? '') })
		return new Response('{}', { status: 200 })
	}) as typeof fetch
})

afterAll(() => {
	globalThis.fetch = originalFetch
})

const { useAppSettingsStore } = await import('../../../stores/settings/app')
const { beforeBreadcrumb, navigationIntegration } = await import('../../logging/sentry')
const { captureError, captureWarning, captureInfo, LoggingContext } = await import('../../logging')
const { flush, getCurrentScope, getIsolationScope } = await import('@sentry/core')

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

type SentEvent = {
	level?: string
	message?: string
	contexts?: { logging?: unknown }
	exception?: { values: { value: string }[] }
}

const sentEvents = () =>
	requests.flatMap((request) =>
		request.body
			.split('\n')
			.filter(Boolean)
			.map((line) => JSON.parse(line) as SentEvent),
	)

describe('beforeBreadcrumb', () => {
	it('keeps only the path of fetch and xhr urls', () => {
		for (const category of ['fetch', 'xhr']) {
			const breadcrumb = beforeBreadcrumb({
				category,
				data: { url: 'https://jellyfin.example.com:8096/Items/abc?api_key=secret&x=1' },
			})
			expect(breadcrumb?.data?.url).toBe('/Items/abc')
		}
	})

	it('leaves other breadcrumbs alone', () => {
		const breadcrumb = { category: 'console', data: { url: 'https://a.b/c?d=e' } }
		expect(beforeBreadcrumb(breadcrumb)?.data?.url).toBe('https://a.b/c?d=e')
	})
})

describe('consent', () => {
	it('sends nothing while Send Analytics is off', async () => {
		useAppSettingsStore.setState({ sendMetrics: false })
		captureError(new Error('off'), LoggingContext.UI, 'off')
		captureWarning(LoggingContext.UI, 'off warning')
		await flush(100)
		await settle()
		expect(requests).toHaveLength(0)
	})

	it('reports errors and warnings with the logging context once turned on', async () => {
		useAppSettingsStore.setState({ sendMetrics: true })
		captureError(new Error('boom'), LoggingContext.Queue, 'queue broke')
		captureWarning(LoggingContext.Playlist, 'careful', 'cause')
		await flush(1000)
		await settle()

		expect(requests.length).toBeGreaterThan(0)
		expect(requests[0]!.url).toBe(
			'https://glitchtip.invalid/api/1/envelope/?sentry_version=7&sentry_key=publickey',
		)
		const events = sentEvents().filter((event) => event.contexts?.logging)
		const error = events.find((event) => event.exception)
		const warning = events.find((event) => event.level === 'warning')
		expect(error?.contexts?.logging).toEqual({ context: 'Queue', message: 'queue broke' })
		expect(error?.exception?.values[0]?.value).toBe('boom')
		expect(warning?.message).toBe('careful')
		expect(warning?.contexts?.logging).toEqual({ context: 'Playlist', error: 'cause' })
	})

	it('stops reporting when turned off again', async () => {
		useAppSettingsStore.setState({ sendMetrics: false })
		await settle()
		const before = requests.length
		captureError(new Error('after off'), LoggingContext.UI)
		await flush(100)
		await settle()
		expect(requests).toHaveLength(before)
	})

	it('captureInfo only logs', () => {
		const calls: unknown[][] = []
		const info = console.info
		console.info = (...args: unknown[]) => void calls.push(args)
		captureInfo(LoggingContext.UI, 'hello')
		console.info = info
		expect(calls).toEqual([['[UI]:', 'hello']])
	})
})

describe('navigationIntegration', () => {
	it('records navigation breadcrumbs and the current route name', () => {
		useAppSettingsStore.setState({ sendMetrics: true })
		const listeners: (() => void)[] = []
		let route: { name: string } | undefined = { name: 'Tabs' }
		navigationIntegration.registerNavigationContainer({
			addListener: (_type, listener) => void listeners.push(listener),
			getCurrentRoute: () => route,
			isReady: () => true,
		})
		route = { name: 'Album' }
		for (const listener of listeners) listener()
		for (const listener of listeners) listener()

		const breadcrumbs = getIsolationScope()
			.getScopeData()
			.breadcrumbs.filter((breadcrumb) => breadcrumb.category === 'navigation')
		expect(breadcrumbs.map((breadcrumb) => breadcrumb.data)).toEqual([
			{ from: undefined, to: 'Tabs' },
			{ from: 'Tabs', to: 'Album' },
		])
		expect(getCurrentScope().getScopeData().transactionName).toBe('Album')
		useAppSettingsStore.setState({ sendMetrics: false })
	})
})
