import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'

export const SERVER = 'https://jellyfin.example'

export type LetterIndexAnswer = { Letter: string; StartIndex: number; Count: number }[]

/**
 * A fake Jellyfin server for the Library tab harnesses. It answers list requests with `items`, and
 * the Better Jellify plugin's endpoints with `letterIndex`, or 404 when that is undefined (a server
 * without the plugin). It records each kind of request apart.
 */
export function fakeServer(items: unknown[]) {
	const server = {
		requests: [] as URLSearchParams[],
		paths: [] as string[],
		letterIndexRequests: [] as URLSearchParams[],
		infoRequests: 0,
		letterIndex: undefined as LetterIndexAnswer | undefined,
		adapter: (async (config: InternalAxiosRequestConfig) => {
			const url = new URL(config.url!, config.baseURL ?? SERVER)
			for (const [key, value] of Object.entries(config.params ?? {}))
				url.searchParams.set(key, String(value))
			const ok = (data: unknown) => ({
				data,
				status: 200,
				statusText: 'OK',
				headers: {},
				config,
			})
			const notFound = () =>
				Object.assign(new Error('Request failed with status code 404'), {
					response: { status: 404 },
				})
			if (url.pathname === '/BetterJellify/Info') {
				server.infoRequests++
				if (!server.letterIndex) throw notFound()
				return ok({ Version: '0.3.0.0', Features: ['NewMusic', 'LetterIndex'] })
			}
			if (url.pathname === '/BetterJellify/LetterIndex') {
				server.letterIndexRequests.push(url.searchParams)
				if (!server.letterIndex) throw notFound()
				return ok({ TotalRecordCount: 2000, Letters: server.letterIndex })
			}
			if (config.method === 'get') {
				server.requests.push(url.searchParams)
				server.paths.push(url.pathname)
			}
			return ok({ Items: items, TotalRecordCount: items.length })
		}) as AxiosAdapter,
	}
	return server
}
