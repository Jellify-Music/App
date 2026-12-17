import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
	continuationFlow,
	coverageGaps,
	firstRunSteps,
	flowHeader,
	mergeContinuation,
	remainingAreas,
	type Steps,
} from '../../lib/continuation'
import type { FlowStatus } from '../../lib/flows'
import type { KnownFailure } from '../../lib/known'
import type { Outcome } from '../../lib/maestro'

const FLOW_FULL = readFileSync(
	path.join(import.meta.dir, '..', '..', '..', 'maestro', 'flow-full.yaml'),
	'utf8',
)
const CONTROL = 'http://127.0.0.1:8097'
const REMAINING = ['quick-actions', 'library', 'search', 'discover', 'settings']

const afterKnownFailure = (): Record<string, FlowStatus> => ({
	setup: 'passed',
	home: 'passed',
	player: 'known-failure',
	'quick-actions': 'skipped',
	library: 'skipped',
	search: 'skipped',
	discover: 'skipped',
	settings: 'skipped',
})

const known: Outcome = {
	result: 'known-failure',
	failedStep: '    Tap on id: library-albums-tab-button... FAILED',
	detail: 'Failed where upstream fails at the pinned SHA.',
}

const searchInput: KnownFailure = {
	flow: 'quick-actions',
	platform: 'android',
	step: 'Assert that id: search-input is visible',
	reason: 'test',
	run: 'https://example.com/run',
}

const FAILED_IN_QUICK_ACTIONS = [
	'Assert that id: search-input is visible... FAILED',
	'Run flows/quick-actions/flow.yaml... FAILED',
].join('\n')

const merge = (
	state: { outcome: Outcome; flows: Record<string, FlowStatus>; steps?: Steps },
	remaining: string[],
	run: { exit: number; failedStep: string | null; marks: string[]; log?: string },
	platform = 'android',
) =>
	mergeContinuation({
		state: { steps: {}, ...state },
		remaining,
		run: { log: '', ...run },
		known: [searchInput],
		platform,
	})

describe('remainingAreas', () => {
	it('lists the areas after the last failed flow', () => {
		expect(remainingAreas(afterKnownFailure())).toEqual(REMAINING)
		expect(
			remainingAreas({
				...afterKnownFailure(),
				'quick-actions': 'passed',
				library: 'failed',
			}),
		).toEqual(['search', 'discover', 'settings'])
	})

	it('is empty when nothing failed', () => {
		expect(remainingAreas({ setup: 'passed', home: 'passed' })).toEqual([])
	})
})

describe('continuationFlow', () => {
	const yaml = continuationFlow(
		flowHeader(FLOW_FULL),
		CONTROL,
		['library', 'search'],
		'continued_1',
	)
	const [header, body] = yaml.split('\n---\n')
	const steps = Bun.YAML.parse(body!) as unknown[]

	it('relaunches without clearing state, so the app is signed in with no player open', () => {
		expect(header).toBe('appId:  com.cosmonautical.jellify')
		expect(steps.slice(0, 3)).toEqual([
			{ launchApp: { stopApp: true } },
			{ extendedWaitUntil: { visible: { id: 'home-tab-button' }, timeout: 30000 } },
			{ startRecording: 'continued_1' },
		])
		expect(yaml).not.toContain('clearState')
		expect(yaml).not.toContain('flows/setup')
	})

	it('marks each remaining area before its flow and ends with end', () => {
		expect(steps.slice(3)).toEqual([
			{ evalScript: `\${http.post('${CONTROL}/__parity/mark', { body: 'library' })}` },
			{ runFlow: 'flows/library/flow.yaml' },
			{ evalScript: `\${http.post('${CONTROL}/__parity/mark', { body: 'search' })}` },
			{ runFlow: 'flows/search/flow.yaml' },
			{ evalScript: `\${http.post('${CONTROL}/__parity/mark', { body: 'end' })}` },
			'stopRecording',
		])
	})
})

describe('mergeContinuation', () => {
	it('passes every remaining area and keeps the known failure when the continuation passes', () => {
		const merged = merge({ outcome: known, flows: afterKnownFailure() }, REMAINING, {
			exit: 0,
			failedStep: null,
			marks: [...REMAINING, 'end'],
		})
		expect(merged.outcome).toBe(known)
		expect(Object.values(merged.flows).filter((s) => s === 'passed')).toHaveLength(7)
		expect(remainingAreas(merged.flows)).toEqual([])
		expect(coverageGaps(merged.flows, merged.outcome, { failedStep: null })).toEqual([])
	})

	it('records a known failure inside a continuation and leaves the rest for the next one', () => {
		const merged = merge({ outcome: known, flows: afterKnownFailure() }, REMAINING, {
			exit: 1,
			failedStep: 'Assert that id: search-input is visible... FAILED',
			marks: ['quick-actions'],
			log: FAILED_IN_QUICK_ACTIONS,
		})
		expect(merged.outcome.result).toBe('known-failure')
		expect(merged.outcome.failedStep).toBe(known.failedStep)
		expect(merged.outcome.detail).toContain('also failed where upstream fails')
		expect(merged.flows['quick-actions']).toBe('known-failure')
		expect(merged.steps).toEqual({
			'quick-actions': 'Assert that id: search-input is visible... FAILED',
		})
		expect(remainingAreas(merged.flows)).toEqual(['library', 'search', 'discover', 'settings'])
	})

	it('does not match the known entry on another platform', () => {
		const merged = merge(
			{ outcome: known, flows: afterKnownFailure() },
			REMAINING,
			{
				exit: 1,
				failedStep: 'Assert that id: search-input is visible... FAILED',
				marks: ['quick-actions'],
				log: FAILED_IN_QUICK_ACTIONS,
			},
			'ios',
		)
		expect(merged.outcome.result).toBe('assertion')
		expect(merged.flows['quick-actions']).toBe('failed')
	})

	it('chains: an unknown failure fails the iteration, later rounds keep covering the rest', () => {
		const first = merge({ outcome: known, flows: afterKnownFailure() }, REMAINING, {
			exit: 1,
			failedStep: '  Assert that id: library-tracks is visible... FAILED',
			marks: ['quick-actions', 'library'],
		})
		expect(first.outcome).toMatchObject({
			result: 'assertion',
			failedStep: '  Assert that id: library-tracks is visible... FAILED',
		})
		expect(first.flows).toMatchObject({ 'quick-actions': 'passed', library: 'failed' })
		const next = remainingAreas(first.flows)
		expect(next).toEqual(['search', 'discover', 'settings'])
		const second = merge(first, next, {
			exit: 1,
			failedStep: '  Tap on id: discover-recently-added... FAILED',
			marks: ['search', 'discover'],
		})
		expect(second.outcome.failedStep).toBe(
			'  Assert that id: library-tracks is visible... FAILED',
		)
		expect(second.outcome.detail).toContain('discover-recently-added')
		const last = merge(second, remainingAreas(second.flows), {
			exit: 0,
			failedStep: null,
			marks: ['settings', 'end'],
		})
		expect(last.flows).toEqual({
			setup: 'passed',
			home: 'passed',
			player: 'known-failure',
			'quick-actions': 'passed',
			library: 'failed',
			search: 'passed',
			discover: 'failed',
			settings: 'passed',
		})
		expect(coverageGaps(last.flows, last.outcome, { failedStep: null })).toEqual([])
		expect(last.steps).toEqual({
			library: '  Assert that id: library-tracks is visible... FAILED',
			discover: '  Tap on id: discover-recently-added... FAILED',
		})
	})

	it('names every remaining area when a continuation never reached a flow', () => {
		const step = '  Assert that id: home-tab-button is visible... FAILED'
		const merged = merge({ outcome: known, flows: afterKnownFailure() }, REMAINING, {
			exit: 1,
			failedStep: step,
			marks: [],
		})
		const gaps = coverageGaps(merged.flows, merged.outcome, { failedStep: step })
		expect(gaps.map((gap) => gap.area)).toEqual(REMAINING)
		expect(gaps[0]!.reason).toBe(
			'not reached: the continuation run after player stopped before this flow (Assert that id: home-tab-button is visible... FAILED)',
		)
	})
})

describe('firstRunSteps', () => {
	it('keeps the failed step of the area the first run stopped in', () => {
		expect(firstRunSteps(afterKnownFailure(), known.failedStep)).toEqual({
			player: known.failedStep,
		})
		expect(firstRunSteps({ setup: 'passed' }, null)).toEqual({})
	})
})

describe('coverageGaps', () => {
	it('explains areas skipped after an ordinary failure or an infra outcome', () => {
		const flows: Record<string, FlowStatus> = { setup: 'failed', home: 'skipped' }
		expect(coverageGaps(flows, { ...known, result: 'assertion' }, null)).toEqual([
			{ area: 'home', reason: 'not reached: setup failed' },
		])
		const infra: Outcome = { result: 'infra', failedStep: null, detail: 'APK install failed.' }
		expect(coverageGaps({ setup: 'skipped' }, infra, null)).toEqual([
			{ area: 'setup', reason: 'not run: APK install failed.' },
		])
	})

	it('says when a known failure had no continuation', () => {
		expect(coverageGaps(afterKnownFailure(), known, null)[0]).toEqual({
			area: 'quick-actions',
			reason: 'not reached: player hit a known upstream failure and no continuation ran',
		})
	})
})
