import { describe, expect, it } from 'bun:test'
import { acceptRequests, acceptScreens, type Expected } from '../lib/expected'
import { renderReport, renderSummary, type ParityResult } from '../report'
import { diffRequests } from '../requests-diff'
import type { ScreenPair } from '../screens-diff'

const pair = (path: string, status: ScreenPair['status']): ScreenPair => ({
	path,
	occurrence: 1,
	upstream: `1-upstream/captures/${path}/1.png`,
	rewrite: `2-rewrite/captures/${path}/1.png`,
	diff: status === 'different' ? `diffs/${path}/1.png` : null,
	diffPixels: status === 'different' ? 100 : 0,
	diffRatio: status === 'different' ? 0.1 : 0,
	status,
})

const record = (flow: string, path: string) => ({
	seq: 1,
	ts: '',
	app: '',
	iteration: 1,
	flow,
	method: 'GET',
	path,
	query: [] as [string, string][],
	status: 200,
	durationMs: 1,
	reqBytes: 0,
	resBytes: 0,
	contentType: null,
	client: null,
})

const expected: Expected = {
	screenshots: [
		{ path: 'settings/*', platform: 'android', reason: 'font', issue: 'https://x/1' },
	],
	requests: [{ flow: 'home', request: 'GET /Accepted', reason: 'cache', issue: 'https://x/2' }],
}

describe('expected differences', () => {
	it('accepts matching screenshot differences on the given platform only', () => {
		const pairs = [pair('settings/settings_hub', 'different'), pair('home/home', 'different')]
		expect(acceptScreens(pairs, expected, 'android').map((p) => p.accepted?.issue)).toEqual([
			'https://x/1',
			undefined,
		])
		expect(acceptScreens(pairs, expected, 'ios').every((p) => !p.accepted)).toBe(true)
	})

	it('moves accepted requests out of the flow lists', () => {
		const diff = diffRequests({
			upstream: [record('home', '/Accepted'), record('home', '/Other')],
			rewrite: [],
		})
		const accepted = acceptRequests(diff, expected)
		expect(accepted).toEqual([
			{ flow: 'home', request: 'GET /Accepted', reason: 'cache', issue: 'https://x/2' },
		])
		expect(diff.flows.home!.onlyUpstream).toEqual([{ request: 'GET /Other', count: 1 }])
	})
})

describe('report', () => {
	const requests = diffRequests({
		upstream: [record('home', '/Items/Latest')],
		rewrite: [record('home', '/Items')],
	})
	const result: ParityResult = {
		platform: 'android',
		generatedAt: '2026-12-05T00:00:00.000Z',
		server: 'https://jellyfin.jellify.app',
		proxied: true,
		iterations: [
			{
				iteration: 1,
				app: 'upstream',
				appId: 'com.cosmonautical.jellify',
				maestro: 'passed',
				failedStep: null,
				detail: 'All Maestro steps passed with no crash or ANR.',
				flows: { setup: 'passed', home: 'passed' },
				dir: '1-upstream',
				steps: {},
				videos: ['1-upstream/full_test_suite.mp4', '1-upstream/continued_test_suite.mp4'],
				coverage: [],
			},
			{
				iteration: 2,
				app: 'rewrite',
				appId: 'com.cosmonautical.jellify.nitro',
				maestro: 'assertion',
				failedStep: 'Assertion is false: id: server_address_screen | visible',
				detail: 'A Maestro step failed with no app crash.',
				flows: { setup: 'failed', home: 'skipped' },
				dir: '2-rewrite',
				steps: { setup: 'Assertion is false: id: server_address_screen | visible' },
				videos: [],
				coverage: [{ area: 'home', reason: 'not reached: setup failed' }],
			},
		],
		compared: { upstream: '1-upstream', rewrite: '2-rewrite' },
		areas: [
			{
				area: 'setup',
				upstream: 'passed',
				rewrite: 'failed: id: server_address_screen | visible',
				verdict: 'differs',
			},
			{
				area: 'player',
				upstream: 'failed: Tap on id: library-albums-tab-button',
				rewrite: 'failed: Tap on id: library-albums-tab-button',
				verdict: 'parity',
			},
		],
		screenshots: [
			pair('setup/initial_launch_state', 'different'),
			pair('home/home', 'missing-rewrite'),
		],
		requests: { ...requests, accepted: [] },
		stability: null,
		timestamps: {
			'1-upstream': {
				'home/home#1': { video: '1-upstream/full_test_suite.mp4', seconds: 83.4 },
			},
		},
	}

	it('links each screenshot to its moment in the recording', () => {
		const html = renderReport(result)
		expect(html).toContain('href="1-upstream/full_test_suite.mp4#t=83.4">video 1:23</a>')
		expect(html.match(/class="stamp"/g)).toHaveLength(1)
	})

	it('renders the stability verdict and the deliberate-change table', () => {
		const checked: ParityResult = {
			...result,
			stability: { stable: false, problems: ['screenshot home/home #1 is missing-rewrite'] },
			detections: [{ mutation: 'limit', detected: true, evidence: 'home: a | b' }],
		}
		const html = renderReport(checked)
		expect(html).toContain('not stable')
		expect(html).toContain('<td>limit</td><td class="v-parity">yes</td>')
		const summary = renderSummary(checked)
		expect(summary).toContain('**Stability (upstream against upstream):** not stable')
		expect(summary).toContain('| limit | yes | home: a \\| b |')
	})

	it('renders the Maestro, screenshot and request sections', () => {
		const html = renderReport(result)
		expect(html).toContain('<h2>Maestro results</h2>')
		expect(html).toContain('<h2>Screenshot pairs</h2>')
		expect(html).toContain('<h2>Request diff</h2>')
		expect(html).toContain('src="1-upstream/captures/setup/initial_launch_state/1.png"')
		expect(html).toContain('href="1-upstream/full_test_suite.mp4">video 1</a>')
		expect(html).toContain('href="1-upstream/continued_test_suite.mp4">video 2</a>')
		expect(html).toContain('Partial coverage')
		expect(html).toContain('<td class="v-differs">differs</td>')
		expect(html).toContain('<li>2-rewrite: home: not reached: setup failed</li>')
		expect(html).toContain('<code>GET /Items/Latest</code>')
		expect(html).toContain('Request differences in the `home` flow (android):')
	})

	it('escapes text from the logs', () => {
		expect(renderReport(result)).toContain('id: server_address_screen | visible')
		const hostile = {
			...result,
			iterations: [{ ...result.iterations[1]!, failedStep: '<script>' }],
		}
		expect(renderReport(hostile)).not.toContain('<code><script>')
	})

	it('summarises results for the job summary', () => {
		const summary = renderSummary(result)
		expect(summary).toContain('## Parity (android)')
		expect(summary).toContain('**Partial coverage:**')
		expect(summary).toContain(
			'| setup | passed | failed: id: server_address_screen \\| visible | differs |',
		)
		expect(summary).toContain(
			'- Upstream itself fails `player` (failed: Tap on id: library-albums-tab-button).',
		)
		expect(summary).toContain('- 2-rewrite: `home` not reached: setup failed')
		expect(summary).toContain(
			'| 2 | rewrite | assertion | `Assertion is false: id: server_address_screen \\| visible` |',
		)
		expect(summary).toContain(
			'2 pairs: 0 same, 1 different, 0 missing-upstream, 1 missing-rewrite, 0 unstable',
		)
		expect(summary).toContain('| home | 1 | 1 | 0 | 0 |')
	})
})
