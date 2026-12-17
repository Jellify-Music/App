import { describe, expect, it } from 'bun:test'
import { areaOutcome, compareAreas, upstreamFailures } from '../../lib/areas'
import type { FlowStatus } from '../../lib/flows'

const upstream = {
	flows: {
		setup: 'passed',
		home: 'passed',
		player: 'known-failure',
		'quick-actions': 'failed',
		library: 'passed',
		search: 'skipped',
	} as Record<string, FlowStatus>,
	steps: {
		player: '    Tap on id: library-albums-tab-button... FAILED',
		'quick-actions': 'Tap on "Tracks"... FAILED',
	},
}

describe('areaOutcome', () => {
	it('reads passed, the failed step without Maestro decoration, or not run', () => {
		expect(areaOutcome(upstream, 'setup')).toBe('passed')
		expect(areaOutcome(upstream, 'player')).toBe('failed: Tap on id: library-albums-tab-button')
		expect(areaOutcome(upstream, 'search')).toBe('not run')
	})
})

describe('compareAreas with mayPass', () => {
	const failedPlayer = {
		flows: { player: 'known-failure' as FlowStatus },
		steps: { player: 'x... FAILED' },
	}
	const passedPlayer = { flows: { player: 'passed' as FlowStatus }, steps: {} }

	it('treats a rewrite pass of a may-pass area as parity, and only there', () => {
		expect(compareAreas(failedPlayer, passedPlayer, ['player'])[0]?.verdict).toBe('parity')
		expect(compareAreas(failedPlayer, passedPlayer)[0]?.verdict).toBe('differs')
	})
})

describe('compareAreas', () => {
	it('judges the rewrite per area against upstream', () => {
		const rewrite = {
			flows: {
				setup: 'passed',
				home: 'failed',
				player: 'known-failure',
				'quick-actions': 'passed',
				library: 'skipped',
				search: 'passed',
			} as Record<string, FlowStatus>,
			steps: {
				home: '  Assert that id: home-tab-button is visible... FAILED',
				player: '    Tap on id: library-albums-tab-button... FAILED',
			},
		}
		expect(compareAreas(upstream, rewrite)).toEqual([
			{ area: 'setup', upstream: 'passed', rewrite: 'passed', verdict: 'parity' },
			{
				area: 'home',
				upstream: 'passed',
				rewrite: 'failed: Assert that id: home-tab-button is visible',
				verdict: 'differs',
			},
			{
				area: 'player',
				upstream: 'failed: Tap on id: library-albums-tab-button',
				rewrite: 'failed: Tap on id: library-albums-tab-button',
				verdict: 'parity',
			},
			{
				area: 'quick-actions',
				upstream: 'failed: Tap on "Tracks"',
				rewrite: 'passed',
				verdict: 'differs',
			},
			{ area: 'library', upstream: 'passed', rewrite: 'not run', verdict: 'differs' },
			{ area: 'search', upstream: 'not run', rewrite: 'passed', verdict: 'no-reference' },
		])
	})

	it('lists the areas upstream itself fails', () => {
		expect(upstreamFailures(compareAreas(upstream, upstream)).map((a) => a.area)).toEqual([
			'player',
			'quick-actions',
		])
	})
})
