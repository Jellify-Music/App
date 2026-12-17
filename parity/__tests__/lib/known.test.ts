import { describe, expect, it } from 'bun:test'
import path from 'node:path'
import type { FlowStatus } from '../../lib/flows'
import { applyKnownFailures, loadKnownFailures, mayPassAreas } from '../../lib/known'
import type { Outcome } from '../../lib/maestro'

const known = loadKnownFailures(path.join(import.meta.dir, '..', '..', 'known-failures.yaml'))

const IOS_LOG = [
	'    Assert that id: player-close-button is not visible... FAILED',
	'  Run header-link.yaml... FAILED',
	'Run flows/player/flow.yaml... FAILED',
].join('\n')

const failedAt = (step: string): Outcome => ({ result: 'assertion', failedStep: step, detail: '' })

const flows = (player: FlowStatus): Record<string, FlowStatus> => ({
	setup: 'passed',
	home: 'passed',
	player,
	library: player === 'passed' ? 'passed' : 'skipped',
})

describe('known-failures.yaml', () => {
	it('lists the upstream header-link failures on both platforms with a run link', () => {
		expect(known.map((k) => [k.platform, k.flow, k.subflow])).toEqual([
			['android', 'player', 'header-link.yaml'],
			['ios', 'player', 'header-link.yaml'],
			['ios', 'player', 'header-link.yaml'],
		])
		for (const entry of known)
			expect(entry.run).toMatch(
				/^https:\/\/github\.com\/Jellify-Music\/(App|Re-Jellify)\/actions\/runs\/\d+$/,
			)
	})
})

describe('applyKnownFailures', () => {
	it('reports the same failure as a known upstream failure', () => {
		const result = applyKnownFailures({
			known,
			platform: 'ios',
			app: 'rewrite',
			outcome: failedAt('    Assert that id: player-close-button is not visible... FAILED'),
			flows: flows('failed'),
			log: IOS_LOG,
		})
		expect(result.outcome.result).toBe('known-failure')
		expect(result.outcome.detail).toContain('actions/runs/47374771722')
		expect(result.flows.player).toBe('known-failure')
	})

	it('also accepts the earlier miniplayer step on iOS', () => {
		const result = applyKnownFailures({
			known,
			platform: 'ios',
			app: 'upstream',
			outcome: failedAt('    Tap on id: miniplayer-test-id... FAILED'),
			flows: flows('failed'),
			log: IOS_LOG,
		})
		expect(result.outcome.result).toBe('known-failure')
		expect(result.outcome.detail).toContain('flaky on iOS')
	})

	it('keeps a failure on another step or platform', () => {
		for (const [platform, step] of [
			['ios', '    Assert that id: player-close-button is visible... FAILED'],
			['android', '    Assert that id: player-close-button is not visible... FAILED'],
		] as const) {
			const result = applyKnownFailures({
				known,
				platform,
				app: 'upstream',
				outcome: failedAt(step),
				flows: flows('failed'),
				log: IOS_LOG,
			})
			expect(result.outcome.result).toBe('assertion')
		}
	})

	it('keeps a failure in another subflow', () => {
		const result = applyKnownFailures({
			known,
			platform: 'ios',
			app: 'upstream',
			outcome: failedAt('    Assert that id: player-close-button is not visible... FAILED'),
			flows: flows('failed'),
			log: IOS_LOG.replace('header-link.yaml', 'queue.yaml'),
		})
		expect(result.outcome.result).toBe('assertion')
	})

	it('fails a rewrite that passes the step upstream fails', () => {
		const result = applyKnownFailures({
			known: known.map((k) => ({ ...k, rewriteMayPass: false })),
			platform: 'android',
			app: 'rewrite',
			outcome: { result: 'passed', failedStep: null, detail: '' },
			flows: flows('passed'),
			log: '',
		})
		expect(result.outcome.result).toBe('assertion')
		expect(result.outcome.detail).toContain('the rewrite passed it')
	})

	it.each(['ios', 'android'] as const)(
		'accepts a rewrite that passes a %s entry marked rewriteMayPass',
		(platform) => {
			const result = applyKnownFailures({
				known,
				platform,
				app: 'rewrite',
				outcome: { result: 'passed', failedStep: null, detail: '' },
				flows: flows('passed'),
				log: '',
			})
			expect(result.outcome.result).toBe('passed')
		},
	)

	it('leaves crashes alone', () => {
		const crash: Outcome = { result: 'crash', failedStep: null, detail: '' }
		expect(
			applyKnownFailures({
				known,
				platform: 'ios',
				app: 'rewrite',
				outcome: crash,
				flows: flows('failed'),
				log: IOS_LOG,
			}).outcome,
		).toBe(crash)
	})
})

describe('mayPassAreas', () => {
	it('lists the player area on both platforms', () => {
		expect(mayPassAreas(known, 'ios')).toEqual(['player'])
		expect(mayPassAreas(known, 'android')).toEqual(['player'])
	})
})
