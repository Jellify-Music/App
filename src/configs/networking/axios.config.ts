/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

const NETWORK_TIMEOUT = 15_000

const nitroAxiosAdapter: AxiosAdapter = async (config) => {
	const url = buildFullURL(config)

	const controller = new AbortController()
	const abortWith = (reason?: unknown) => controller.abort(reason)

	const external = config.signal
	const onExternalAbort = () => abortWith((external as any)?.reason)
	if (external) {
		if (external.aborted) abortWith((external as any).reason)
		else external.addEventListener?.('abort', onExternalAbort, { once: true })
	}

	config.cancelToken?.promise.then((cancel) => abortWith(cancel))

	let timeoutId: ReturnType<typeof setTimeout> | undefined
	if (config.timeout && config.timeout > 0) {
		timeoutId = setTimeout(() => {
			abortWith(
				new AxiosError(
					`timeout of ${config.timeout}ms exceeded`,
					AxiosError.ECONNABORTED,
					config,
				),
			)
		}, config.timeout)
	}

	try {
		const headers = AxiosHeaders.from(config.headers as any).toJSON() as Record<string, unknown>
		const normalizedHeaders: Record<string, string> = {}
		for (const [key, value] of Object.entries(headers)) {
			if (value === undefined || value === null) continue
			normalizedHeaders[key] = Array.isArray(value) ? value.join(',') : String(value)
		}

		const requestPromise = fetch(url, {
			method: (config.method ?? 'get').toUpperCase(),
			headers: normalizedHeaders,
			body: config.data,
			signal: controller.signal,
		} as any).then(async (fetched) => {
			const rawBody = await fetched.text()
			let data: unknown = null
			if (rawBody.length > 0) {
				try {
					data = JSON.parse(rawBody)
				} catch {
					data = rawBody
				}
			}
			return { response: fetched, data }
		})

		const canceledPromise = new Promise<never>((_, reject) => {
			const onAbort = () => {
				const reason = (controller.signal as any).reason
				if (reason instanceof AxiosError) {
					reject(reason)
					return
				}
				reject(
					new AxiosError(reason?.message ?? 'canceled', AxiosError.ERR_CANCELED, config),
				)
			}

			if (controller.signal.aborted) {
				onAbort()
				return
			}

			controller.signal.addEventListener('abort', onAbort, { once: true })
		})

		const { response, data } = await Promise.race([requestPromise, canceledPromise])

		const responseHeaders = new AxiosHeaders()
		response.headers.forEach((value: string, key: string) => responseHeaders.set(key, value))

		const axiosResponse: AxiosResponse = {
			data,
			status: response.status,
			statusText: response.statusText,
			headers: responseHeaders,
			config,
			request: null,
		}

		const validate = config.validateStatus
		if (!validate || validate(response.status)) return axiosResponse

		throw new AxiosError(
			`Request failed with status code ${response.status}`,
			Math.floor(response.status / 100) === 4
				? AxiosError.ERR_BAD_REQUEST
				: AxiosError.ERR_BAD_RESPONSE,
			config,
			null,
			axiosResponse,
		)
	} catch (err: any) {
		if (err?.name === 'AbortError' || controller.signal.aborted) {
			if (err instanceof AxiosError) throw err
			throw new AxiosError(err?.message ?? 'canceled', AxiosError.ERR_CANCELED, config)
		}
		throw err
	} finally {
		if (timeoutId !== undefined) clearTimeout(timeoutId)
		external?.removeEventListener?.('abort', onExternalAbort)
	}
}

export function buildFullURL(config: InternalAxiosRequestConfig): string {
	let url = config.url ?? ''
	const isAbsolute = /^([a-z][a-z\d+\-.]*:)?\/\//i.test(url)
	if (config.baseURL && !isAbsolute) {
		url = config.baseURL.replace(/\/+$/, '') + '/' + url.replace(/^\/+/, '')
	}
	if (config.params) {
		const serializer = config.paramsSerializer
		const qs =
			typeof serializer === 'function'
				? serializer(config.params)
				: new URLSearchParams(config.params as Record<string, string>).toString()
		if (qs) url += (url.includes('?') ? '&' : '?') + qs
	}
	return url
}

const AXIOS_INSTANCE = axios.create({
	timeout: NETWORK_TIMEOUT,
	adapter: nitroAxiosAdapter,
})

export default AXIOS_INSTANCE
