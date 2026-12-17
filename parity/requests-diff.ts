import { existsSync, readFileSync } from 'node:fs'
import type { Client, RequestRecord } from './proxy'
import normalization from './request-normalization.json'

export const EXPECTED_CLIENT = { name: 'Jellify', version: '1.4.2' }
const ORDERED_LIMIT = 200

export type Counted = { request: string; count: number }

export type FlowDiff = {
	onlyUpstream: Counted[]
	onlyRewrite: Counted[]
	countMismatch: { request: string; upstream: number; rewrite: number }[]
	unstable: string[]
	ordered: { upstream: string | null; rewrite: string | null }[]
}

export type RequestsDiff = {
	flows: Record<string, FlowDiff>
	headers: { upstream: Client[]; rewrite: Client[]; issues: string[] }
}

const placeholders = new Set(normalization.placeholders)

export function normalize(record: Pick<RequestRecord, 'method' | 'path' | 'query'>) {
	const params = record.query
		.map(([key, value]) => [key, placeholders.has(key) ? `<${key}>` : value] as const)
		.sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : x > y ? 1 : 0) : a < b ? -1 : 1))
	const query = params.map(([key, value]) => `${key}=${value}`).join('&')
	return `${record.method} ${record.path}${query ? `?${query}` : ''}`
}

export function readLog(file: string): RequestRecord[] {
	if (!existsSync(file)) return []
	return readFileSync(file, 'utf8')
		.split('\n')
		.filter(Boolean)
		.map((line) => JSON.parse(line) as RequestRecord)
}

function byFlow(records: RequestRecord[]) {
	const flows = new Map<string, string[]>()
	for (const record of records) {
		const list = flows.get(record.flow) ?? []
		list.push(normalize(record))
		flows.set(record.flow, list)
	}
	return flows
}

function count(list: readonly string[]) {
	const counts = new Map<string, number>()
	for (const item of list) counts.set(item, (counts.get(item) ?? 0) + 1)
	return counts
}

/** Aligns two request sequences by their longest common subsequence. */
export function align(a: readonly string[], b: readonly string[]) {
	const table = Array.from({ length: a.length + 1 }, () =>
		new Array<number>(b.length + 1).fill(0),
	)
	for (let i = a.length - 1; i >= 0; i--)
		for (let j = b.length - 1; j >= 0; j--)
			table[i]![j] =
				a[i] === b[j]
					? table[i + 1]![j + 1]! + 1
					: Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
	const rows: FlowDiff['ordered'] = []
	let i = 0
	let j = 0
	while (i < a.length || j < b.length) {
		if (i < a.length && j < b.length && a[i] === b[j]) {
			rows.push({ upstream: a[i++]!, rewrite: b[j++]! })
		} else if (j >= b.length || (i < a.length && table[i + 1]![j]! >= table[i]![j + 1]!)) {
			rows.push({ upstream: a[i++]!, rewrite: null })
		} else {
			rows.push({ upstream: null, rewrite: b[j++]! })
		}
	}
	return rows
}

function clients(records: RequestRecord[]) {
	const seen = new Map<string, Client>()
	for (const { client } of records) if (client) seen.set(JSON.stringify(client), client)
	return [...seen.values()]
}

function headerIssues(upstream: Client[], rewrite: Client[]) {
	const issues: string[] = []
	for (const [app, list] of [
		['upstream', upstream],
		['rewrite', rewrite],
	] as const) {
		for (const client of list) {
			if (client.name !== EXPECTED_CLIENT.name)
				issues.push(
					`${app} sends Client="${client.name}", expected "${EXPECTED_CLIENT.name}"`,
				)
			if (client.version !== EXPECTED_CLIENT.version)
				issues.push(
					`${app} sends Version="${client.version}", expected "${EXPECTED_CLIENT.version}"`,
				)
		}
	}
	if (upstream.length > 0 && rewrite.length === 0)
		issues.push('rewrite sent no Jellyfin authorization header')
	const ids = (list: Client[]) =>
		[...new Set(list.map((c) => `${c.device}/${c.deviceId}`))].sort()
	if (upstream.length > 0 && rewrite.length > 0 && ids(upstream).join() !== ids(rewrite).join())
		issues.push(
			`Device/DeviceId differ: upstream ${ids(upstream).join(', ')}; rewrite ${ids(rewrite).join(', ')}`,
		)
	return issues
}

/**
 * Per flow: requests only one app made and requests both made a different number of times.
 * With a second upstream run, requests whose count differs between the two upstream runs are
 * `unstable` and left out of the other lists.
 */
export function diffRequests(runs: {
	upstream: RequestRecord[]
	upstreamAgain?: RequestRecord[]
	rewrite: RequestRecord[]
}): RequestsDiff {
	const upstream = byFlow(runs.upstream)
	const again = runs.upstreamAgain ? byFlow(runs.upstreamAgain) : undefined
	const rewrite = byFlow(runs.rewrite)
	const flowNames = [
		...new Set([...upstream.keys(), ...(again?.keys() ?? []), ...rewrite.keys()]),
	]
	const flows: Record<string, FlowDiff> = {}
	for (const flow of flowNames) {
		const a = upstream.get(flow) ?? []
		const b = rewrite.get(flow) ?? []
		const ca = count(a)
		const cb = count(b)
		const unstable = new Set<string>()
		if (again) {
			const cc = count(again.get(flow) ?? [])
			for (const key of new Set([...ca.keys(), ...cc.keys()]))
				if (ca.get(key) !== cc.get(key)) unstable.add(key)
		}
		const diff: FlowDiff = {
			onlyUpstream: [],
			onlyRewrite: [],
			countMismatch: [],
			unstable: [...unstable].sort(),
			ordered: align(a.slice(0, ORDERED_LIMIT), b.slice(0, ORDERED_LIMIT)),
		}
		for (const key of [...new Set([...ca.keys(), ...cb.keys()])].sort()) {
			if (unstable.has(key)) continue
			const x = ca.get(key) ?? 0
			const y = cb.get(key) ?? 0
			if (y === 0) diff.onlyUpstream.push({ request: key, count: x })
			else if (x === 0) diff.onlyRewrite.push({ request: key, count: y })
			else if (x !== y) diff.countMismatch.push({ request: key, upstream: x, rewrite: y })
		}
		flows[flow] = diff
	}
	const upstreamClients = clients(runs.upstream)
	const rewriteClients = clients(runs.rewrite)
	return {
		flows,
		headers: {
			upstream: upstreamClients,
			rewrite: rewriteClients,
			issues: headerIssues(upstreamClients, rewriteClients),
		},
	}
}

export function differenceCount(diff: FlowDiff) {
	return diff.onlyUpstream.length + diff.onlyRewrite.length + diff.countMismatch.length
}
