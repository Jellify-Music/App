import { existsSync, readFileSync } from 'node:fs'
import type { RequestsDiff } from '../requests-diff'
import type { ScreenPair } from '../screens-diff'

export type Acceptance = { reason: string; issue: string }

type ScreenshotEntry = Acceptance & { path: string; platform?: string }
type RequestEntry = Acceptance & { request: string; flow?: string }

export type Expected = { screenshots: ScreenshotEntry[]; requests: RequestEntry[] }

export type AcceptedPair = ScreenPair & { accepted?: Acceptance }

export function loadExpected(file: string): Expected {
	if (!existsSync(file)) return { screenshots: [], requests: [] }
	const parsed = Bun.YAML.parse(readFileSync(file, 'utf8')) as Partial<Expected> | null
	const expected = { screenshots: parsed?.screenshots ?? [], requests: parsed?.requests ?? [] }
	for (const entry of [...expected.screenshots, ...expected.requests])
		if (!entry.reason?.trim() || !entry.issue?.trim())
			throw new Error(
				`Expected difference ${'path' in entry ? entry.path : entry.request} needs a reason and an issue`,
			)
	return expected
}

const matches = (pattern: string, value: string) =>
	pattern === value || new Bun.Glob(pattern).match(value)

const acceptance = ({ reason, issue }: Acceptance): Acceptance => ({ reason, issue })

export function acceptScreens(pairs: ScreenPair[], expected: Expected, platform: string) {
	return pairs.map((pair): AcceptedPair => {
		if (pair.status === 'same' || pair.status === 'unstable') return pair
		const entry = expected.screenshots.find(
			(e) => (!e.platform || e.platform === platform) && matches(e.path, pair.path),
		)
		return entry ? { ...pair, accepted: acceptance(entry) } : pair
	})
}

export type AcceptedRequest = { flow: string; request: string } & Acceptance

/** Removes accepted requests from the per-flow lists and returns them separately. */
export function acceptRequests(diff: RequestsDiff, expected: Expected) {
	const accepted: AcceptedRequest[] = []
	for (const [flow, flowDiff] of Object.entries(diff.flows)) {
		const find = (request: string) =>
			expected.requests.find(
				(e) => (!e.flow || e.flow === flow) && matches(e.request, request),
			)
		const keep = <T extends { request: string }>(items: T[]) =>
			items.filter((item) => {
				const entry = find(item.request)
				if (entry) accepted.push({ flow, request: item.request, ...acceptance(entry) })
				return !entry
			})
		flowDiff.onlyUpstream = keep(flowDiff.onlyUpstream)
		flowDiff.onlyRewrite = keep(flowDiff.onlyRewrite)
		flowDiff.countMismatch = keep(flowDiff.countMismatch)
	}
	return accepted
}
