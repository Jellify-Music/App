import { describe, expect, it } from 'bun:test'
import type { RequestRecord } from '../proxy'
import { align, diffRequests, normalize } from '../requests-diff'

let seq = 0
function request(
	flow: string,
	pathAndQuery: string,
	options: { method?: string; client?: RequestRecord['client'] } = {},
): RequestRecord {
	const url = new URL(pathAndQuery, 'http://x')
	return {
		seq: ++seq,
		ts: '',
		app: '',
		iteration: 1,
		flow,
		method: options.method ?? 'GET',
		path: url.pathname,
		query: [...url.searchParams],
		status: 200,
		durationMs: 1,
		reqBytes: 0,
		resBytes: 0,
		contentType: null,
		client: options.client === undefined ? null : options.client,
	}
}

describe('normalize', () => {
	it('sorts the query and replaces volatile values', () => {
		expect(
			normalize(
				request(
					'home',
					'/Audio/1/universal?UserId=u&PlaySessionId=123&api_key=<redacted>&DeviceId=d&MaxStreamingBitrate=1',
				),
			),
		).toBe(
			'GET /Audio/1/universal?DeviceId=<DeviceId>&MaxStreamingBitrate=1&PlaySessionId=<PlaySessionId>&UserId=u&api_key=<api_key>',
		)
	})

	it('keeps image tags and media source ids', () => {
		expect(normalize(request('home', '/Items/1/Images/Primary?tag=abc&MediaSourceId=m'))).toBe(
			'GET /Items/1/Images/Primary?MediaSourceId=m&tag=abc',
		)
	})

	it('keeps repeated keys in a stable order', () => {
		expect(normalize(request('home', '/Items?Fields=b&Fields=a'))).toBe(
			'GET /Items?Fields=a&Fields=b',
		)
	})
})

describe('diffRequests', () => {
	it('classifies requests only one app made and different counts per flow', () => {
		const diff = diffRequests({
			upstream: [
				request('home', '/Items?Limit=50'),
				request('home', '/Items/Latest'),
				request('home', '/Items/Latest'),
				request('search', '/Search/Hints?searchTerm=a'),
			],
			rewrite: [
				request('home', '/Items?Limit=20'),
				request('home', '/Items/Latest'),
				request('search', '/Search/Hints?searchTerm=a'),
			],
		})
		expect(diff.flows.home!.onlyUpstream).toEqual([
			{ request: 'GET /Items?Limit=50', count: 1 },
		])
		expect(diff.flows.home!.onlyRewrite).toEqual([{ request: 'GET /Items?Limit=20', count: 1 }])
		expect(diff.flows.home!.countMismatch).toEqual([
			{ request: 'GET /Items/Latest', upstream: 2, rewrite: 1 },
		])
		expect(diff.flows.search).toMatchObject({
			onlyUpstream: [],
			onlyRewrite: [],
			countMismatch: [],
		})
	})

	it('lists only unstable requests for two upstream runs', () => {
		const a = [request('home', '/Items/Latest'), request('home', '/Users/u/Items/Resume')]
		const b = [request('home', '/Items/Latest'), request('home', '/Items/Latest')]
		const diff = diffRequests({ upstream: a, upstreamAgain: b, rewrite: b })
		expect(diff.flows.home).toMatchObject({
			onlyUpstream: [],
			onlyRewrite: [],
			countMismatch: [],
			unstable: ['GET /Items/Latest', 'GET /Users/u/Items/Resume'],
		})
	})

	it('flags client headers that differ from upstream', () => {
		const client = { name: 'Jellify', version: '1.4.2', device: 'Pixel 6', deviceId: 'a' }
		const diff = diffRequests({
			upstream: [request('setup', '/System/Info/Public', { client })],
			rewrite: [
				request('setup', '/System/Info/Public', {
					client: { ...client, version: '0.0.1', deviceId: 'b' },
				}),
			],
		})
		expect(diff.headers.issues).toEqual([
			'rewrite sends Version="0.0.1", expected "1.4.2"',
			'Device/DeviceId differ: upstream Pixel 6/a; rewrite Pixel 6/b',
		])
	})
})

describe('header check', () => {
	it('flags a rewrite that never authenticated', () => {
		const client = { name: 'Jellify', version: '1.4.2', device: 'd', deviceId: 'a' }
		const diff = diffRequests({
			upstream: [request('setup', '/System/Info/Public', { client })],
			rewrite: [],
		})
		expect(diff.headers.issues).toEqual(['rewrite sent no Jellyfin authorization header'])
	})
})

describe('align', () => {
	it('lines up common requests and leaves gaps for the rest', () => {
		expect(align(['a', 'b', 'c'], ['a', 'x', 'c'])).toEqual([
			{ upstream: 'a', rewrite: 'a' },
			{ upstream: 'b', rewrite: null },
			{ upstream: null, rewrite: 'x' },
			{ upstream: 'c', rewrite: 'c' },
		])
	})
})
