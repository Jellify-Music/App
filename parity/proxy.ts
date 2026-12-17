import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import upstream from './upstream.json'

export type RunInfo = { app: string; iteration: number | string; platform: string }

export type Client = { name: string; version: string; device: string; deviceId: string }

export type RequestRecord = {
	seq: number
	ts: string
	app: string
	iteration: number | string
	flow: string
	method: string
	path: string
	query: [string, string][]
	status: number
	durationMs: number
	reqBytes: number
	resBytes: number | null
	contentType: string | null
	client: Client | null
	bodyKeys?: string[]
}

export const REDACTED = '<redacted>'
const SECRET_PARAM = /^(api_?key|(access_?)?token)$/i
const SIGN_IN_PATH = /^\/users\/authenticatebyname$/i
const BODY_KEY_PATHS = /^\/(sessions\/playing|users\/authenticatebyname)/i
const HOP_BY_HOP = [
	'connection',
	'keep-alive',
	'proxy-connection',
	'transfer-encoding',
	'upgrade',
	'te',
	'trailer',
]

export function redactQuery(params: URLSearchParams): [string, string][] {
	return [...params].map(([key, value]) => [key, SECRET_PARAM.test(key) ? REDACTED : value])
}

export function parseAuthorization(header: string | null) {
	const fields: Record<string, string> = {}
	if (!header) return fields
	for (const [, key, value] of header.matchAll(/(\w+)="([^"]*)"/g)) fields[key!] = value!
	return fields
}

export function clientOf(headers: Headers): Client | null {
	const fields = parseAuthorization(
		headers.get('authorization') ?? headers.get('x-emby-authorization'),
	)
	if (fields.Client === undefined) return null
	return {
		name: fields.Client,
		version: fields.Version ?? '',
		device: fields.Device ?? '',
		deviceId: fields.DeviceId ?? '',
	}
}

/** Only the key set of session reports and sign-ins is kept, never their values. */
export function bodyKeys(method: string, pathname: string, body: ArrayBuffer | undefined) {
	if (method !== 'POST' || !BODY_KEY_PATHS.test(pathname) || !body?.byteLength) return undefined
	try {
		const json: unknown = JSON.parse(new TextDecoder().decode(body))
		return json && typeof json === 'object' && !Array.isArray(json)
			? Object.keys(json).sort()
			: []
	} catch {
		return []
	}
}

type Socket = {
	target: string
	headers: Record<string, string>
	protocols: string[]
	upstream?: WebSocket
	queue: (string | Uint8Array)[]
}

export function startProxy(options: {
	target: string
	outRoot: string
	port?: number
	controlPort: number
	hostname?: string
	traffic?: boolean
}) {
	const target = new URL(options.target)
	const state = {
		run: null as RunInfo | null,
		flow: 'pre-setup',
		seq: 0,
		dir: null as string | null,
		marks: [] as string[],
	}

	const record = (entry: Omit<RequestRecord, 'seq' | 'ts' | 'app' | 'iteration' | 'flow'>) => {
		if (!state.run || !state.dir) return
		const line: RequestRecord = {
			seq: ++state.seq,
			ts: new Date().toISOString(),
			app: state.run.app,
			iteration: state.run.iteration,
			flow: state.flow,
			...entry,
		}
		appendFileSync(path.join(state.dir, 'requests.jsonl'), `${JSON.stringify(line)}\n`)
	}

	const control = Bun.serve({
		hostname: '127.0.0.1',
		port: options.controlPort,
		async fetch(req) {
			const { pathname } = new URL(req.url)
			if (req.method === 'GET' && pathname === '/__parity/health')
				return Response.json({
					ok: true,
					run: state.run,
					flow: state.flow,
					marks: state.marks,
				})
			if (req.method !== 'POST') return new Response('not found', { status: 404 })
			if (pathname === '/__parity/run') {
				const run = (await req.json()) as RunInfo
				state.run = run
				state.flow = 'pre-setup'
				state.seq = 0
				state.marks = []
				state.dir = path.join(options.outRoot, run.platform, `${run.iteration}-${run.app}`)
				mkdirSync(state.dir, { recursive: true })
				writeFileSync(path.join(state.dir, 'requests.jsonl'), '')
				writeFileSync(path.join(state.dir, 'marks.jsonl'), '')
				return Response.json({ ok: true })
			}
			if (pathname === '/__parity/mark') {
				const flow = (await req.text()).trim()
				state.flow = flow
				state.marks.push(flow)
				if (state.dir)
					appendFileSync(
						path.join(state.dir, 'marks.jsonl'),
						`${JSON.stringify({ flow, ts: new Date().toISOString(), seq: state.seq })}\n`,
					)
				return Response.json({ ok: true })
			}
			if (pathname === '/__parity/stop') {
				const marks = state.marks
				state.run = null
				state.dir = null
				return Response.json({ ok: true, marks })
			}
			return new Response('not found', { status: 404 })
		},
	})

	const traffic =
		options.traffic === false
			? null
			: Bun.serve<Socket>({
					hostname: options.hostname ?? '127.0.0.1',
					port: options.port ?? 8096,
					async fetch(req, server) {
						const url = new URL(req.url)
						const upstreamUrl = new URL(url.pathname + url.search, target)
						const client = clientOf(req.headers)
						const query = redactQuery(url.searchParams)
						if (req.headers.get('upgrade')?.toLowerCase() === 'websocket') {
							upstreamUrl.protocol = target.protocol === 'https:' ? 'wss:' : 'ws:'
							const headers: Record<string, string> = {}
							for (const name of [
								'authorization',
								'x-emby-authorization',
								'user-agent',
							]) {
								const value = req.headers.get(name)
								if (value) headers[name] = value
							}
							record({
								method: 'WS',
								path: url.pathname,
								query,
								status: 101,
								durationMs: 0,
								reqBytes: 0,
								resBytes: null,
								contentType: null,
								client,
							})
							const protocols = (req.headers.get('sec-websocket-protocol') ?? '')
								.split(',')
								.map((p) => p.trim())
								.filter(Boolean)
							if (
								server.upgrade(req, {
									data: {
										target: upstreamUrl.href,
										headers,
										protocols,
										queue: [],
									},
									headers: protocols[0]
										? { 'Sec-WebSocket-Protocol': protocols[0] }
										: undefined,
								})
							)
								return undefined
							return new Response('upgrade failed', { status: 400 })
						}
						const headers = new Headers(req.headers)
						headers.delete('host')
						for (const name of HOP_BY_HOP) headers.delete(name)
						const body =
							req.method === 'GET' || req.method === 'HEAD'
								? undefined
								: await req.arrayBuffer()
						const started = performance.now()
						let response: Response
						try {
							response = await fetch(upstreamUrl, {
								method: req.method,
								headers,
								body,
								redirect: 'manual',
								decompress: false,
							})
						} catch (error) {
							response = new Response(`parity proxy: ${error}`, { status: 502 })
						}
						const responseHeaders = new Headers(response.headers)
						for (const name of HOP_BY_HOP) responseHeaders.delete(name)
						const location = responseHeaders.get('location')
						if (location?.startsWith(target.origin))
							responseHeaders.set(
								'location',
								`${url.protocol}//${req.headers.get('host') ?? url.host}${location.slice(target.origin.length)}`,
							)
						const length = response.headers.get('content-length')
						record({
							method: req.method,
							path: url.pathname,
							query,
							status: response.status,
							durationMs: Math.round(performance.now() - started),
							reqBytes: body?.byteLength ?? 0,
							resBytes: length === null ? null : Number(length),
							contentType: response.headers.get('content-type'),
							client,
							bodyKeys: bodyKeys(req.method, url.pathname, body),
						})
						if (
							state.flow === 'setup' &&
							req.method === 'POST' &&
							response.ok &&
							SIGN_IN_PATH.test(url.pathname)
						)
							state.flow = 'home'
						const empty =
							req.method === 'HEAD' || [101, 204, 205, 304].includes(response.status)
						return new Response(empty ? null : response.body, {
							status: response.status,
							statusText: response.statusText,
							headers: responseHeaders,
						})
					},
					websocket: {
						open(ws) {
							const socket = new WebSocket(ws.data.target, {
								headers: ws.data.headers,
								protocols: ws.data.protocols,
							})
							socket.binaryType = 'arraybuffer'
							ws.data.upstream = socket
							socket.onopen = () => {
								for (const message of ws.data.queue) socket.send(message)
								ws.data.queue = []
							}
							socket.onmessage = (event) =>
								ws.send(
									typeof event.data === 'string'
										? event.data
										: new Uint8Array(event.data),
								)
							socket.onclose = () => ws.close()
							socket.onerror = () => ws.close()
						},
						message(ws, message) {
							const socket = ws.data.upstream
							const data =
								typeof message === 'string' ? message : new Uint8Array(message)
							if (socket?.readyState === WebSocket.OPEN) socket.send(data)
							else ws.data.queue.push(data)
						},
						close(ws) {
							ws.data.upstream?.close()
						},
					},
				})

	return {
		state,
		port: traffic?.port,
		controlPort: control.port,
		async stop() {
			traffic?.stop(true)
			control.stop(true)
		},
	}
}

if (import.meta.main) {
	const { values } = parseArgs({
		options: {
			target: { type: 'string', default: upstream.server },
			port: { type: 'string', default: '8096' },
			'control-port': { type: 'string', default: '8097' },
			out: { type: 'string', default: 'parity-out' },
		},
	})
	const proxy = startProxy({
		target: values.target!,
		outRoot: values.out!,
		port: Number(values.port),
		controlPort: Number(values['control-port']),
	})
	console.log(
		`parity proxy: http://127.0.0.1:${proxy.port} -> ${values.target}, control on 127.0.0.1:${proxy.controlPort}`,
	)
}
