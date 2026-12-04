import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { AxiosError } from 'axios'
import AXIOS_INSTANCE, { buildFullURL } from '../../networking/axios.config'

type FetchInit = {
	method?: string
	body?: unknown
	headers: Record<string, string>
	[key: string]: unknown
}

type FetchCall = { url: string; init: FetchInit }

const realFetch = globalThis.fetch
let calls: FetchCall[] = []

const respond = (status: number, body: string, headers: Record<string, string> = {}) =>
	new Response(body, { status, headers })

const mockFetch = (handler: (url: string, init: FetchInit) => Promise<Response> | Response) => {
	globalThis.fetch = (async (url: string, init: FetchInit) => {
		calls.push({ url, init })
		return handler(url, init)
	}) as unknown as typeof fetch
}

beforeEach(() => {
	calls = []
})

afterEach(() => {
	globalThis.fetch = realFetch
})

describe('buildFullURL', () => {
	it('joins baseURL and url with a single slash', () => {
		expect(buildFullURL({ baseURL: 'https://a.b///', url: '/x/y' } as never)).toBe(
			'https://a.b/x/y',
		)
	})

	it('keeps absolute urls', () => {
		expect(buildFullURL({ baseURL: 'https://a.b', url: 'http://c.d/x' } as never)).toBe(
			'http://c.d/x',
		)
		expect(buildFullURL({ baseURL: 'https://a.b', url: '//c.d/x' } as never)).toBe('//c.d/x')
	})

	it('serialises params with URLSearchParams', () => {
		expect(
			buildFullURL({ url: 'https://a.b/x', params: { a: '1', b: 'two words' } } as never),
		).toBe('https://a.b/x?a=1&b=two+words')
	})

	it('appends with & when the url already has a query', () => {
		expect(buildFullURL({ url: 'https://a.b/x?z=1', params: { a: '1' } } as never)).toBe(
			'https://a.b/x?z=1&a=1',
		)
	})

	it('prefers paramsSerializer when it is a function', () => {
		expect(
			buildFullURL({
				url: 'https://a.b/x',
				params: { a: [1, 2] },
				paramsSerializer: () => 'a=1,2',
			} as never),
		).toBe('https://a.b/x?a=1,2')
	})

	it('adds nothing for an empty query string', () => {
		expect(buildFullURL({ url: 'https://a.b/x', params: {} } as never)).toBe('https://a.b/x')
	})
})

describe('AXIOS_INSTANCE', () => {
	it('has a 15 second timeout', () => {
		expect(AXIOS_INSTANCE.defaults.timeout).toBe(15_000)
	})

	it('sends method, flattened headers and untransformed body', async () => {
		mockFetch(() => respond(200, '{"ok":true}'))
		await AXIOS_INSTANCE.post('https://a.b/x', 'raw-body', {
			headers: { 'Content-Type': 'text/plain', 'X-Null': null as never, 'X-Num': 5 as never },
		})
		expect(calls[0]!.url).toBe('https://a.b/x')
		expect(calls[0]!.init.method).toBe('POST')
		expect(calls[0]!.init.body).toBe('raw-body')
		expect(calls[0]!.init.headers['Content-Type']).toBe('text/plain')
		expect(calls[0]!.init.headers['X-Num']).toBe('5')
		expect('X-Null' in calls[0]!.init.headers).toBe(false)
	})

	it('parses JSON bodies', async () => {
		mockFetch(() => respond(200, '{"a":1}', { 'x-h': 'v' }))
		const response = await AXIOS_INSTANCE.get('https://a.b/x')
		expect(response.data).toEqual({ a: 1 })
		expect(response.status).toBe(200)
		expect(response.headers['x-h']).toBe('v')
	})

	it('falls back to the raw text when the body is not JSON', async () => {
		mockFetch(() => respond(200, 'not json'))
		expect((await AXIOS_INSTANCE.get('https://a.b/x')).data).toBe('not json')
	})

	it('resolves an empty body to null', async () => {
		mockFetch(() => respond(200, ''))
		expect((await AXIOS_INSTANCE.get('https://a.b/x')).data).toBeNull()
	})

	it('rejects 4xx with ERR_BAD_REQUEST', async () => {
		mockFetch(() => respond(404, '{"m":1}'))
		const error = (await AXIOS_INSTANCE.get('https://a.b/x').catch((e) => e)) as AxiosError
		expect(error).toBeInstanceOf(AxiosError)
		expect(error.message).toBe('Request failed with status code 404')
		expect(error.code).toBe(AxiosError.ERR_BAD_REQUEST)
		expect(error.response?.status).toBe(404)
		expect(error.response?.data).toEqual({ m: 1 })
	})

	it('rejects 5xx with ERR_BAD_RESPONSE', async () => {
		mockFetch(() => respond(503, ''))
		const error = (await AXIOS_INSTANCE.get('https://a.b/x').catch((e) => e)) as AxiosError
		expect(error.message).toBe('Request failed with status code 503')
		expect(error.code).toBe(AxiosError.ERR_BAD_RESPONSE)
	})

	it('honours validateStatus', async () => {
		mockFetch(() => respond(404, ''))
		const response = await AXIOS_INSTANCE.get('https://a.b/x', { validateStatus: () => true })
		expect(response.status).toBe(404)
	})

	it('rejects with ECONNABORTED when the timeout elapses', async () => {
		mockFetch(() => new Promise<Response>(() => {}))
		const error = (await AXIOS_INSTANCE.get('https://a.b/x', { timeout: 20 }).catch(
			(e) => e,
		)) as AxiosError
		expect(error.message).toBe('timeout of 20ms exceeded')
		expect(error.code).toBe(AxiosError.ECONNABORTED)
	})

	it('uses the 15000ms default in the timeout message', async () => {
		const realSetTimeout = globalThis.setTimeout
		globalThis.setTimeout = ((fn: () => void, ms?: number) =>
			realSetTimeout(fn, ms === 15_000 ? 20 : ms)) as typeof setTimeout
		try {
			mockFetch(() => new Promise<Response>(() => {}))
			const error = (await AXIOS_INSTANCE.get('https://a.b/x').catch((e) => e)) as AxiosError
			expect(error.message).toBe('timeout of 15000ms exceeded')
			expect(error.code).toBe('ECONNABORTED')
		} finally {
			globalThis.setTimeout = realSetTimeout
		}
	})

	it('rejects 401 with the message sign-in relies on', async () => {
		mockFetch(() => respond(401, ''))
		const error = (await AXIOS_INSTANCE.get('https://a.b/x').catch((e) => e)) as AxiosError
		expect(error.message).toBe('Request failed with status code 401')
	})

	it('rejects with ERR_CANCELED when the signal aborts', async () => {
		mockFetch(() => new Promise<Response>(() => {}))
		const controller = new AbortController()
		const pending = AXIOS_INSTANCE.get('https://a.b/x', { signal: controller.signal }).catch(
			(e) => e,
		)
		controller.abort()
		const error = (await pending) as AxiosError
		expect(error.code).toBe(AxiosError.ERR_CANCELED)
	})

	it('rejects immediately for an already aborted signal', async () => {
		mockFetch(() => new Promise<Response>(() => {}))
		const controller = new AbortController()
		controller.abort()
		const error = (await AXIOS_INSTANCE.get('https://a.b/x', {
			signal: controller.signal,
		}).catch((e) => e)) as AxiosError
		expect(error.code).toBe(AxiosError.ERR_CANCELED)
	})

	it('propagates network failures unchanged', async () => {
		mockFetch(() => Promise.reject(new TypeError('Network request failed')))
		const error = await AXIOS_INSTANCE.get('https://a.b/x').catch((e) => e)
		expect(error.message).toBe('Network request failed')
	})
})
