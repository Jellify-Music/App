import type { MutationName } from '../mutations'
import { differenceCount, type RequestsDiff } from '../requests-diff'
import type { AreaComparison } from './areas'
import type { AcceptedPair } from './expected'

export type Detection = { mutation: MutationName; detected: boolean; evidence: string }

type Compared = {
	areas: readonly AreaComparison[] | null
	screenshots: readonly AcceptedPair[]
	requests: RequestsDiff | null
}

const LIMIT = /([?&])Limit=\d+/i
const withoutLimit = (request: string) => request.replace(LIMIT, '$1Limit=_')

const detectors: Record<MutationName, (compared: Compared) => string | null> = {
	testid: ({ areas }) => {
		const area = areas?.find((a) => a.area === 'home' && a.verdict === 'differs')
		return area ? `${area.area}: upstream ${area.upstream}, rewrite ${area.rewrite}` : null
	},
	limit: ({ requests }) => {
		for (const [flow, diff] of Object.entries(requests?.flows ?? {})) {
			if (differenceCount(diff) === 0) continue
			const rewrite = new Map(
				diff.onlyRewrite.map((r) => [withoutLimit(r.request), r.request]),
			)
			for (const { request } of diff.onlyUpstream) {
				const other = rewrite.get(withoutLimit(request))
				if (other) return `${flow}: upstream ${request}, rewrite ${other}`
			}
		}
		return null
	},
	move: ({ screenshots }) => {
		const pair = screenshots.find(
			(p) => p.path.startsWith('home/') && p.status === 'different' && p.diff && !p.accepted,
		)
		return pair
			? `${pair.path} #${pair.occurrence}: ${(pair.diffRatio * 100).toFixed(2)}% of the pixels differ, overlay ${pair.diff}`
			: null
	},
}

/** Whether each deliberate change is visible in the comparison of the two runs. */
export function detectMutations(compared: Compared, names: readonly MutationName[]): Detection[] {
	return names.map((mutation) => {
		const evidence = detectors[mutation](compared)
		return {
			mutation,
			detected: evidence !== null,
			evidence: evidence ?? 'not visible in the report',
		}
	})
}
