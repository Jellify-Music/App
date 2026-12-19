import { describe, expect, it } from 'bun:test'
import { checkStability } from '../../lib/stability'
import type { AcceptedPair } from '../../lib/expected'
import { diffRequests } from '../../requests-diff'
import type { RequestRecord } from '../../proxy'

const record = (flow: string, path: string, query: [string, string][] = []): RequestRecord => ({
	seq: 1,
	ts: '',
	app: '',
	iteration: 1,
	flow,
	method: 'GET',
	path,
	query,
	status: 200,
	durationMs: 1,
	reqBytes: 0,
	resBytes: 0,
	contentType: null,
	client: null,
})

const pair = (status: AcceptedPair['status']): AcceptedPair => ({
	path: 'home/home',
	occurrence: 1,
	upstream: 'a',
	rewrite: 'b',
	diff: null,
	diffPixels: 0,
	diffRatio: 0,
	status,
})

const areas = [{ area: 'home', upstream: 'passed', rewrite: 'passed', verdict: 'parity' as const }]

describe('checkStability', () => {
	const runA = [record('home', '/Items/Latest'), record('home', '/Sessions/Playing')]
	const runB = [
		record('home', '/Items/Latest'),
		record('home', '/Sessions/Playing'),
		record('home', '/Sessions/Playing'),
	]

	it('is stable when two runs differ only in unstable entries', () => {
		const requests = diffRequests({ upstream: runA, upstreamAgain: runB, rewrite: runB })
		expect(requests.flows.home!.unstable).toEqual(['GET /Sessions/Playing'])
		expect(
			checkStability({ areas, screenshots: [pair('same'), pair('unstable')], requests }),
		).toEqual({
			stable: true,
			problems: [],
		})
	})

	it('reports areas that end differently and screenshot pairs a run never reached', () => {
		const requests = diffRequests({ upstream: runA, upstreamAgain: runB, rewrite: runB })
		const result = checkStability({
			areas: [{ ...areas[0]!, rewrite: 'failed: x', verdict: 'differs' }],
			screenshots: [pair('missing-rewrite'), pair('different')],
			requests,
		})
		expect(result.stable).toBe(false)
		expect(result.problems).toEqual([
			'area home: run 1 passed, run 2 failed: x',
			'screenshot home/home #1 is missing-rewrite',
			'screenshot home/home #1 is different',
		])
	})
})
