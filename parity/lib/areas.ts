import type { Steps } from './continuation'
import type { FlowStatus } from './flows'

export type AreaVerdict = 'parity' | 'differs' | 'no-reference'

export type AreaComparison = {
	area: string
	upstream: string
	rewrite: string
	verdict: AreaVerdict
}

type Run = { flows: Record<string, FlowStatus>; steps: Steps }

const NOT_RUN = 'not run'

/** `passed`, `failed: <step>` or `not run`. */
export function areaOutcome(run: Run, area: string) {
	const status = run.flows[area]
	if (status === 'passed') return 'passed'
	if (status === 'failed' || status === 'known-failure') {
		const step = run.steps[area]?.trim().replace(/\.\.\. FAILED$/i, '')
		return `failed: ${step ?? 'unknown step'}`
	}
	return NOT_RUN
}

/**
 * Upstream's outcome per area is the reference: the rewrite has parity in an area when it ends
 * the same way, passing or failing the same step, or passes an area whose known upstream failure
 * allows it. An area upstream did not run has no reference.
 */
export function compareAreas(
	upstream: Run,
	rewrite: Run,
	mayPass: readonly string[] = [],
): AreaComparison[] {
	return Object.keys(upstream.flows).map((area) => {
		const expected = areaOutcome(upstream, area)
		const actual = areaOutcome(rewrite, area)
		const rewritePassedKnownFailure =
			mayPass.includes(area) && expected.startsWith('failed: ') && actual === 'passed'
		const verdict: AreaVerdict =
			expected === NOT_RUN
				? 'no-reference'
				: expected === actual || rewritePassedKnownFailure
					? 'parity'
					: 'differs'
		return { area, upstream: expected, rewrite: actual, verdict }
	})
}

export function upstreamFailures(areas: readonly AreaComparison[]) {
	return areas.filter((a) => a.upstream.startsWith('failed: '))
}
