import { differenceCount, type RequestsDiff } from '../requests-diff'
import type { AreaComparison } from './areas'
import type { AcceptedPair } from './expected'

export type Stability = { stable: boolean; problems: string[] }

/**
 * Two runs of the same upstream build must differ only in `unstable` entries: every area ends the
 * same way, every screenshot pair is `same` or `unstable`, no request is only in one run or has a
 * stable count that differs.
 */
export function checkStability(compared: {
	areas: readonly AreaComparison[]
	screenshots: readonly AcceptedPair[]
	requests: RequestsDiff | null
}): Stability {
	const problems: string[] = []
	for (const a of compared.areas)
		if (a.verdict === 'differs')
			problems.push(`area ${a.area}: run 1 ${a.upstream}, run 2 ${a.rewrite}`)
	for (const pair of compared.screenshots)
		if (pair.status !== 'same' && pair.status !== 'unstable')
			problems.push(`screenshot ${pair.path} #${pair.occurrence} is ${pair.status}`)
	for (const [flow, diff] of Object.entries(compared.requests?.flows ?? {}))
		if (differenceCount(diff) > 0)
			problems.push(
				`flow ${flow}: ${differenceCount(diff)} requests differ and are not unstable`,
			)
	return { stable: problems.length === 0, problems }
}
