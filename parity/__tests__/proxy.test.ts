import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { bodyKeys, parseAuthorization, redactQuery, startProxy, type RequestRecord } from '../proxy'

const TOKEN = '0123456789abcdef0123456789abcdef'
const AUTH = `MediaBrowser Client="Jellify", Device="Pixel 6", DeviceId="abc", Version="1.4.2", Token="${TOKEN}"`

let server: ReturnType<typeof Bun.serve>
let proxy: ReturnType<typeof startProxy>
let outRoot: string
let base: string
let controlUrl: string
const seenProtocols: (string | null)[] = []
const seen: { method: string; url: string; host: string | null; body: string }[] = []

beforeAll(() => {
	server = Bun.serve({
		port: 0,
		async fetch(req, srv) {
			const url = new URL(req.url)
			if (url.pathname === '/socket') {
				const protocol = req.headers.get('sec-websocket-protocol')
				seenProtocols.push(protocol)
				return srv.upgrade(req, {
					data: undefined,
					headers: protocol ? { 'Sec-WebSocket-Protocol': protocol } : undefined,
				})
					? undefined
					: new Response('no', { status: 400 })
			}
			seen.push({
				method: req.method,
				url: req.url,
				host: req.headers.get('host'),
				body: await req.text(),
			})
			if (url.pathname === '/redirect')
				return new Response(null, {
					status: 302,
					headers: { location: `http://127.0.0.1:${srv.port}/Items/1` },
				})
			if (url.pathname === '/gzip')
				return new Response(gzipSync('compressed body'), {
					headers: { 'content-encoding': 'gzip', 'content-type': 'text/plain' },
				})
			return Response.json({ ok: true })
		},
		websocket: {
			message(ws, message) {
				ws.send(`echo ${message}`)
			},
		},
	})
	outRoot = mkdtempSync(path.join(tmpdir(), 'parity-proxy-'))
	proxy = startProxy({
		target: `http://127.0.0.1:${server.port}`,
		outRoot,
		port: 0,
		controlPort: 0,
	})
	base = `http://127.0.0.1:${proxy.port}`
	controlUrl = `http://127.0.0.1:${proxy.controlPort}`
})

afterAll(async () => {
	await proxy.stop()
	server.stop(true)
})

const post = (route: string, body: string) =>
	fetch(`${controlUrl}/__parity/${route}`, { method: 'POST', body })

const log = (dir: string) =>
	readFileSync(path.join(outRoot, dir, 'requests.jsonl'), 'utf8')
		.split('\n')
		.filter(Boolean)
		.map((line) => JSON.parse(line) as RequestRecord)

describe('helpers', () => {
	it('parses the MediaBrowser authorization header', () => {
		expect(parseAuthorization(AUTH)).toMatchObject({ Client: 'Jellify', Version: '1.4.2' })
	})

	it('redacts api keys and tokens and keeps the parameter order', () => {
		expect(
			redactQuery(new URLSearchParams(`b=2&api_key=${TOKEN}&a=1&ApiKey=x&AccessToken=y`)),
		).toEqual([
			['b', '2'],
			['api_key', '<redacted>'],
			['a', '1'],
			['ApiKey', '<redacted>'],
			['AccessToken', '<redacted>'],
		])
	})

	it('keeps only the key set of sign-ins and session reports', () => {
		const body = new TextEncoder().encode(JSON.stringify({ Username: 'jerry', Pw: 'secret' }))
			.buffer as ArrayBuffer
		expect(bodyKeys('POST', '/Users/AuthenticateByName', body)).toEqual(['Pw', 'Username'])
		expect(bodyKeys('POST', '/Sessions/Playing/Progress', body)).toEqual(['Pw', 'Username'])
		expect(bodyKeys('POST', '/Items', body)).toBeUndefined()
	})
})

describe('proxy', () => {
	it('forwards requests and records them per flow without secrets', async () => {
		await post('run', JSON.stringify({ app: 'upstream', iteration: 1, platform: 'android' }))
		const first = await fetch(`${base}/System/Info/Public`)
		expect(await first.json()).toEqual({ ok: true })
		await post('mark', 'setup')
		await fetch(`${base}/Users/AuthenticateByName`, {
			method: 'POST',
			headers: { Authorization: AUTH, 'Content-Type': 'application/json' },
			body: JSON.stringify({ Username: 'jerry', Pw: 'hunter2' }),
		})
		await post('mark', 'home')
		await fetch(`${base}/Items?SortBy=DatePlayed&Limit=50&api_key=${TOKEN}`, {
			headers: { 'X-Emby-Authorization': AUTH },
		})
		const stopped = (await (await post('stop', '')).json()) as { marks: string[] }
		expect(stopped.marks).toEqual(['setup', 'home'])

		const records = log('android/1-upstream')
		expect(records.map((r) => [r.seq, r.flow, r.method, r.path])).toEqual([
			[1, 'pre-setup', 'GET', '/System/Info/Public'],
			[2, 'setup', 'POST', '/Users/AuthenticateByName'],
			[3, 'home', 'GET', '/Items'],
		])
		expect(records[1]!.bodyKeys).toEqual(['Pw', 'Username'])
		expect(records[2]!.query).toEqual([
			['SortBy', 'DatePlayed'],
			['Limit', '50'],
			['api_key', '<redacted>'],
		])
		expect(records[2]!.client).toEqual({
			name: 'Jellify',
			version: '1.4.2',
			device: 'Pixel 6',
			deviceId: 'abc',
		})
		expect(records[2]!.status).toBe(200)
		expect(seen.at(-1)!.url).toContain(`api_key=${TOKEN}`)
		expect(seen.find((s) => s.body.includes('hunter2'))).toBeDefined()

		const written =
			readFileSync(path.join(outRoot, 'android/1-upstream/requests.jsonl'), 'utf8') +
			readFileSync(path.join(outRoot, 'android/1-upstream/marks.jsonl'), 'utf8')
		expect(written).not.toContain(TOKEN)
		expect(written).not.toContain('hunter2')
	})

	it('records the requests after a sign-in under home before the home mark', async () => {
		await post('run', JSON.stringify({ app: 'upstream', iteration: 3, platform: 'android' }))
		await post('mark', 'setup')
		await fetch(`${base}/Users/AuthenticateByName`, { method: 'POST', body: '{}' })
		await fetch(`${base}/Items?Limit=50`)
		const stopped = (await (await post('stop', '')).json()) as { marks: string[] }
		expect(stopped.marks).toEqual(['setup'])
		expect(log('android/3-upstream').map((r) => [r.flow, r.path])).toEqual([
			['setup', '/Users/AuthenticateByName'],
			['home', '/Items'],
		])
	})

	it('sends the real host upstream and keeps redirects on the proxy', async () => {
		await post('run', JSON.stringify({ app: 'rewrite', iteration: 2, platform: 'ios' }))
		const response = await fetch(`${base}/redirect`, { redirect: 'manual' })
		expect(seen.at(-1)!.host).toBe(`127.0.0.1:${server.port}`)
		expect(response.headers.get('location')).toBe(`${base}/Items/1`)
	})

	it('passes compressed bodies through unchanged', async () => {
		const response = await fetch(`${base}/gzip`)
		expect(await response.text()).toBe('compressed body')
	})

	it('tunnels WebSockets and logs them as WS', async () => {
		const ws = new WebSocket(
			`${base.replace('http', 'ws')}/socket?api_key=${TOKEN}&deviceId=abc`,
		)
		const reply = await new Promise<string>((resolve, reject) => {
			ws.onopen = () => ws.send('ping')
			ws.onmessage = (event) => resolve(String(event.data))
			ws.onerror = reject
		})
		ws.close()
		expect(reply).toBe('echo ping')
		await post('stop', '')
		const socket = log('ios/2-rewrite').find((r) => r.method === 'WS')!
		expect(socket.path).toBe('/socket')
		expect(socket.query).toEqual([
			['api_key', '<redacted>'],
			['deviceId', 'abc'],
		])
	})

	it('keeps the WebSocket subprotocol', async () => {
		const ws = new WebSocket(`${base.replace('http', 'ws')}/socket`, ['jellyfin'])
		const protocol = await new Promise<string>((resolve, reject) => {
			ws.onopen = () => resolve(ws.protocol)
			ws.onerror = reject
		})
		await new Promise((resolve) => setTimeout(resolve, 50))
		ws.close()
		expect(protocol).toBe('jellyfin')
		expect(seenProtocols.at(-1)).toBe('jellyfin')
	})

	it('reports health', async () => {
		const health = await (await fetch(`${controlUrl}/__parity/health`)).json()
		expect(health).toMatchObject({ ok: true, run: null })
	})
})
