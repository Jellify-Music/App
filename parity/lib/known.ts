import { existsSync, readFileSync } from 'node:fs'
import type { FlowStatus } from './flows'
import type { Outcome } from './maestro'

export type KnownFailure = {
	flow: string
	subflow?: string
	platform: string
	step: string
	reason: string
	run: string
	rewriteMayPass?: boolean
}

export function loadKnownFailures(file: string): KnownFailure[] {
	if (!existsSync(file)) return []
	const parsed = Bun.YAML.parse(readFileSync(file, 'utf8')) as {
		failures?: KnownFailure[]
	} | null
	return parsed?.failures ?? []
}

const stepOf = (line: string | null) => line?.trim().replace(/\.\.\. FAILED$/i, '') ?? null

export const describeKnown = (known: KnownFailure) =>
	`\`${known.step}\` in ${[known.flow, known.subflow].filter(Boolean).join('/')} (${known.reason}: ${known.run})`

/** The entry for a failed flow whose failing step, subflow and flow match the Maestro log. */
export function findKnown(options: {
	known: readonly KnownFailure[]
	platform: string
	flows: Record<string, FlowStatus>
	failedStep: string | null
	log: string
}) {
	const { platform, flows, failedStep, log } = options
	return options.known.find(
		(k) =>
			k.platform === platform &&
			flows[k.flow] === 'failed' &&
			stepOf(failedStep) === k.step &&
			log.includes(`Run flows/${k.flow}/flow.yaml... FAILED`) &&
			(!k.subflow || log.includes(`Run ${k.subflow}... FAILED`)),
	)
}

/**
 * Upstream fails some steps at the pinned SHA. A run that fails exactly there, in the same flow,
 * subflow and step, is a known upstream failure. A rewrite run that gets past such a step does not
 * behave like upstream, so it fails, unless the entry sets `rewriteMayPass`.
 */
/** Areas where a known failure is flaky or an upstream bug, so a rewrite that passes it is not a difference. */
export const mayPassAreas = (known: readonly KnownFailure[], platform: string) => [
	...new Set(known.filter((k) => k.platform === platform && k.rewriteMayPass).map((k) => k.flow)),
]

export function applyKnownFailures(options: {
	known: readonly KnownFailure[]
	platform: string
	app: string
	outcome: Outcome
	flows: Record<string, FlowStatus>
	log: string
}): { outcome: Outcome; flows: Record<string, FlowStatus> } {
	const { platform, app, outcome, flows, log } = options
	const known = options.known.filter((k) => k.platform === platform && k.flow in flows)
	if (outcome.result === 'assertion') {
		const match = findKnown({ known, platform, flows, failedStep: outcome.failedStep, log })
		if (match)
			return {
				outcome: {
					result: 'known-failure',
					failedStep: outcome.failedStep,
					detail: `Failed where upstream fails at the pinned SHA: ${describeKnown(match)}.`,
				},
				flows: { ...flows, [match.flow]: 'known-failure' },
			}
	}
	if (app === 'rewrite' && outcome.result === 'passed') {
		const passed = known.find((k) => !k.rewriteMayPass && flows[k.flow] === 'passed')
		if (passed)
			return {
				outcome: {
					result: 'assertion',
					failedStep: passed.step,
					detail: `Upstream fails ${describeKnown(passed)}; the rewrite passed it, so it does not behave like upstream.`,
				},
				flows,
			}
	}
	return { outcome, flows }
}
