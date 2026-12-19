export const HOSTED_ADDRESS = 'jellyfin.jellify.app'
export const HOSTED_SERVER = `https://${HOSTED_ADDRESS}`

type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

const HOSTED_URL = /^https?:\/\/jellyfin\.jellify\.app(?=[:/?#]|$)/i

function describeRequest(input: string | URL | Request, init?: RequestInit) {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
	const method =
		init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')
	return { url, method: method.toUpperCase() }
}

/** Rejects and reports, so the test fails, every request to the hosted server but GETs. */
export function readOnlyHostedServer(next: Fetch, report: (error: Error) => void): Fetch {
	return (input, init) => {
		const { url, method } = describeRequest(input, init)
		if (method === 'GET' || !HOSTED_URL.test(url)) return next(input, init)
		const error = new Error(
			`${method} ${url}: harness tests must not write to ${HOSTED_ADDRESS}`,
		)
		report(error)
		return Promise.reject(error)
	}
}

globalThis.fetch = readOnlyHostedServer(globalThis.fetch, (error) =>
	queueMicrotask(() => {
		throw error
	}),
) as typeof fetch
