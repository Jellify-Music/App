import { upstreamFailures, type AreaComparison } from './lib/areas'
import type { Gap, Steps } from './lib/continuation'
import type { AcceptedPair, AcceptedRequest } from './lib/expected'
import type { Detection } from './lib/detection'
import type { FlowStatus } from './lib/flows'
import type { MaestroResult } from './lib/maestro'
import type { Stability } from './lib/stability'
import { formatSeconds, type Stamp } from './lib/timestamps'
import { differenceCount, type FlowDiff, type RequestsDiff } from './requests-diff'

export type IterationResult = {
	iteration: number
	app: string
	appId: string
	maestro: MaestroResult
	failedStep: string | null
	detail: string
	flows: Record<string, FlowStatus>
	dir: string
	steps: Steps
	videos: string[]
	coverage: Gap[]
}

export type ParityResult = {
	platform: string
	generatedAt: string
	server: string
	proxied: boolean
	iterations: IterationResult[]
	compared: { upstream: string; rewrite: string; upstreamAgain?: string } | null
	areas: AreaComparison[] | null
	screenshots: AcceptedPair[]
	requests: (RequestsDiff & { accepted: AcceptedRequest[] }) | null
	stability: Stability | null
	timestamps: Record<string, Record<string, Stamp>>
	detections?: Detection[]
	error?: string
}

const escape = (text: string) =>
	text.replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
	)

const statuses = ['same', 'different', 'missing-upstream', 'missing-rewrite', 'unstable'] as const

export function screenshotCounts(pairs: readonly AcceptedPair[]) {
	const counts: Record<string, number> = Object.fromEntries(statuses.map((s) => [s, 0]))
	counts.accepted = 0
	for (const pair of pairs) {
		counts[pair.status]!++
		if (pair.accepted) counts.accepted++
	}
	return counts
}

export function flowIssueText(platform: string, flow: string, diff: FlowDiff) {
	const lines = [`Request differences in the \`${flow}\` flow (${platform}):`, '']
	for (const { request, count } of diff.onlyUpstream)
		lines.push(`- only upstream (${count}x): \`${request}\``)
	for (const { request, count } of diff.onlyRewrite)
		lines.push(`- only rewrite (${count}x): \`${request}\``)
	for (const { request, upstream, rewrite } of diff.countMismatch)
		lines.push(`- upstream ${upstream}x, rewrite ${rewrite}x: \`${request}\``)
	return lines.join('\n')
}

function maestroSection(result: ParityResult) {
	const areas = [...new Set(result.iterations.flatMap((i) => Object.keys(i.flows)))]
	const head = ['#', 'App', 'Result', 'First failing step', ...areas, 'Files']
		.map((h) => `<th>${escape(h)}</th>`)
		.join('')
	const rows = result.iterations.map((it) => {
		const files = [
			...it.videos.map((video, i) => `<a href="${escape(video)}">video ${i + 1}</a>`),
			`<a href="${escape(it.dir)}/maestro-output.log">maestro log</a>`,
		].join(' · ')
		return `<tr><td>${it.iteration}</td><td>${escape(it.app)} <small>${escape(it.appId)}</small></td><td class="r-${it.maestro}">${it.maestro}</td><td class="step"><code>${escape(it.failedStep ?? '')}</code></td>${areas
			.map((a) => `<td class="f-${it.flows[a] ?? 'skipped'}">${it.flows[a] ?? ''}</td>`)
			.join('')}<td>${files}</td></tr>`
	})
	const gaps = result.iterations.flatMap((it) =>
		it.coverage.map((gap) => `${it.iteration}-${it.app}: ${gap.area}: ${gap.reason}`),
	)
	const coverage = gaps.length
		? `<h3 class="r-crash">Partial coverage</h3><p>These flows did not run, so nothing in them was compared:</p><ul>${gaps.map((g) => `<li>${escape(g)}</li>`).join('')}</ul>`
		: ''
	const perArea = result.areas
		? `<h3>Per area (upstream is the reference)</h3><table><thead><tr><th>Area</th><th>Upstream</th><th>Rewrite</th><th>Verdict</th></tr></thead><tbody>${result.areas
				.map(
					(a) =>
						`<tr><td>${escape(a.area)}</td><td>${escape(a.upstream)}</td><td>${escape(a.rewrite)}</td><td class="v-${a.verdict}">${a.verdict}</td></tr>`,
				)
				.join('')}</tbody></table>`
		: ''
	return `<section><h2>Maestro results</h2><table><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table>${perArea}${coverage}</section>`
}

const image = (src: string | null, stamp?: Stamp) =>
	src
		? `<a href="${escape(src)}"><img loading="lazy" src="${escape(src)}"></a>${stamp ? `<a class="stamp" href="${escape(stamp.video)}#t=${stamp.seconds.toFixed(1)}">video ${formatSeconds(stamp.seconds)}</a>` : ''}`
		: '<em>none</em>'

const stampOf = (result: ParityResult, src: string | null, pair: AcceptedPair) =>
	src ? result.timestamps[src.split('/')[0]!]?.[`${pair.path}#${pair.occurrence}`] : undefined

function screenshotSection(result: ParityResult) {
	if (!result.compared)
		return '<section><h2>Screenshot pairs</h2><p>Needs an upstream and a rewrite run, or two upstream runs.</p></section>'
	const counts = screenshotCounts(result.screenshots)
	const filters = ['all', ...statuses, 'accepted']
		.map(
			(s) =>
				`<button data-filter="${s}">${s} (${s === 'all' ? result.screenshots.length : counts[s]})</button>`,
		)
		.join('')
	const byArea = new Map<string, Record<string, number>>()
	for (const pair of result.screenshots) {
		const area = pair.path.split('/')[0]!
		const row = byArea.get(area) ?? {}
		row[pair.status] = (row[pair.status] ?? 0) + 1
		byArea.set(area, row)
	}
	const totals = [...byArea]
		.map(
			([area, row]) =>
				`<tr><td>${escape(area)}</td>${statuses.map((s) => `<td>${row[s] ?? 0}</td>`).join('')}</tr>`,
		)
		.join('')
	const rows = result.screenshots.map((pair) => {
		const tags = `${pair.status}${pair.accepted ? ' accepted' : ''}`
		const accepted = pair.accepted
			? `<br>accepted: ${escape(pair.accepted.reason)} <a href="${escape(pair.accepted.issue)}">issue</a>`
			: ''
		const sizes = pair.sizes
			? `<br>sizes ${pair.sizes.upstream.join('×')} vs ${pair.sizes.rewrite.join('×')}`
			: ''
		const beyond =
			pair.beyondNoise === undefined
				? ''
				: `<br>${(pair.beyondNoise * 100).toFixed(2)}% outside what changed between the upstream runs`
		return `<tr data-status="${tags}"><td><code>${escape(pair.path)}</code> #${pair.occurrence}<br><span class="s-${pair.status}">${pair.status}</span><br>${(pair.diffRatio * 100).toFixed(2)}% (${pair.diffPixels} px)${beyond}${sizes}${accepted}</td><td>${image(pair.upstream, stampOf(result, pair.upstream, pair))}</td><td>${image(pair.rewrite, stampOf(result, pair.rewrite, pair))}</td><td>${image(pair.diff)}</td></tr>`
	})
	return `<section><h2>Screenshot pairs</h2><p>Compared ${escape(result.compared.upstream)} with ${escape(result.compared.rewrite)}${result.compared.upstreamAgain ? `; unstable against ${escape(result.compared.upstreamAgain)}` : ''}.</p>
<table class="totals"><thead><tr><th>Area</th>${statuses.map((s) => `<th>${s}</th>`).join('')}</tr></thead><tbody>${totals}</tbody></table>
<div class="filters">${filters}</div>
<table class="pairs"><thead><tr><th>Screenshot</th><th>Upstream</th><th>Rewrite</th><th>Diff</th></tr></thead><tbody>${rows.join('')}</tbody></table></section>`
}

function list(title: string, items: string[]) {
	if (items.length === 0) return ''
	return `<h4>${escape(title)} (${items.length})</h4><ul>${items.map((i) => `<li><code>${escape(i)}</code></li>`).join('')}</ul>`
}

function requestSection(result: ParityResult) {
	const requests = result.requests
	if (!requests)
		return `<section><h2>Request diff</h2><p>${result.proxied ? 'Needs an upstream and a rewrite run.' : 'Not recorded: the run used --no-proxy.'}</p></section>`
	const headerIssues = requests.headers.issues.length
		? `<ul>${requests.headers.issues.map((i) => `<li>${escape(i)}</li>`).join('')}</ul>`
		: '<p>Client, Version and Device headers match.</p>'
	const flows = Object.entries(requests.flows).map(([flow, diff]) => {
		const ordered = diff.ordered
			.map(
				(row) =>
					`<tr class="${row.upstream === row.rewrite ? '' : 'mismatch'}"><td><code>${escape(row.upstream ?? '')}</code></td><td><code>${escape(row.rewrite ?? '')}</code></td></tr>`,
			)
			.join('')
		return `<details${differenceCount(diff) ? ' open' : ''}><summary><strong>${escape(flow)}</strong>: ${differenceCount(diff)} differences, ${diff.unstable.length} unstable</summary>
${list(
	'Only upstream',
	diff.onlyUpstream.map((r) => `${r.count}x ${r.request}`),
)}
${list(
	'Only rewrite',
	diff.onlyRewrite.map((r) => `${r.count}x ${r.request}`),
)}
${list(
	'Different counts',
	diff.countMismatch.map((r) => `upstream ${r.upstream}x, rewrite ${r.rewrite}x: ${r.request}`),
)}
${list('Unstable (differs between upstream runs)', diff.unstable)}
${differenceCount(diff) ? `<h4>Copy as issue text</h4><textarea readonly rows="6">${escape(flowIssueText(result.platform, flow, diff))}</textarea>` : ''}
<details><summary>Ordered view (first 200 requests, aligned)</summary><table class="ordered"><thead><tr><th>Upstream</th><th>Rewrite</th></tr></thead><tbody>${ordered}</tbody></table></details>
</details>`
	})
	const accepted = list(
		'Accepted differences',
		requests.accepted.map((a) => `${a.flow}: ${a.request} (${a.reason}, ${a.issue})`),
	)
	return `<section><h2>Request diff</h2><h3>Headers</h3>${headerIssues}<h3>Per flow</h3>${flows.join('')}${accepted}</section>`
}

function checkSection(result: ParityResult) {
	const parts: string[] = []
	if (result.stability) {
		const { stable, problems } = result.stability
		parts.push(
			`<h3 class="${stable ? 'v-parity' : 'v-differs'}">Stability (upstream against upstream): ${stable ? 'stable' : 'not stable'}</h3>${list('Not stable', problems)}`,
		)
	}
	if (result.detections)
		parts.push(
			`<h3>Deliberate changes</h3><table><thead><tr><th>Change</th><th>Caught</th><th>Evidence</th></tr></thead><tbody>${result.detections
				.map(
					(d) =>
						`<tr><td>${escape(d.mutation)}</td><td class="${d.detected ? 'v-parity' : 'v-differs'}">${d.detected ? 'yes' : 'no'}</td><td><code>${escape(d.evidence)}</code></td></tr>`,
				)
				.join('')}</tbody></table>`,
		)
	return parts.length ? `<section><h2>Checks</h2>${parts.join('')}</section>` : ''
}

export function renderReport(result: ParityResult) {
	return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Parity report (${escape(result.platform)})</title>
<style>
body{font:14px system-ui,sans-serif;margin:24px;color:#222}
table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ddd;padding:4px 8px;vertical-align:top;text-align:left}
.pairs img{max-width:240px;max-height:520px;display:block}
.r-passed,.f-passed,.s-same{color:#17803d}.r-assertion,.r-crash,.f-failed,.s-different,.s-missing-upstream,.s-missing-rewrite{color:#c62828;font-weight:600}
.v-parity{color:#17803d}.v-differs{color:#c62828;font-weight:600}.v-no-reference,.r-infra,.f-skipped,.s-unstable,.r-known-failure,.f-known-failure{color:#8a6d00}
.ordered tr.mismatch td{background:#fff4e5}
.filters button{margin:0 4px 8px 0}textarea{width:100%;font:12px monospace}
details{margin:8px 0}.stamp{font-size:12px}code{font-size:12px;overflow-wrap:anywhere}.step{min-width:280px}
</style></head><body>
<h1>Parity report: ${escape(result.platform)}</h1>
<p>${escape(result.generatedAt)} · server ${escape(result.server)} · ${result.proxied ? 'through the recording proxy' : 'direct (--no-proxy)'}</p>
${result.error ? `<pre class="r-crash">${escape(result.error)}</pre>` : ''}
${maestroSection(result)}
${checkSection(result)}
${screenshotSection(result)}
${requestSection(result)}
<script>
for (const button of document.querySelectorAll('[data-filter]')) button.onclick = () => {
	const f = button.dataset.filter
	for (const row of document.querySelectorAll('.pairs tbody tr'))
		row.hidden = f !== 'all' && !row.dataset.status.split(' ').includes(f)
}
</script>
</body></html>
`
}

export function renderSummary(result: ParityResult) {
	const lines = [`## Parity (${result.platform})`, '']
	if (result.error) lines.push('```', result.error, '```', '')
	lines.push('| # | App | Maestro | First failing step |', '|---|---|---|---|')
	for (const it of result.iterations)
		lines.push(
			`| ${it.iteration} | ${it.app} | ${it.maestro} | ${it.failedStep ? `\`${it.failedStep.replace(/\|/g, '\\|')}\`` : ''} |`,
		)
	lines.push('')
	if (result.areas) {
		const cell = (text: string) => text.replace(/\|/g, '\\|')
		lines.push('| Area | Upstream | Rewrite | Verdict |', '|---|---|---|---|')
		for (const a of result.areas)
			lines.push(`| ${a.area} | ${cell(a.upstream)} | ${cell(a.rewrite)} | ${a.verdict} |`)
		lines.push('')
		for (const a of upstreamFailures(result.areas))
			lines.push(`- Upstream itself fails \`${a.area}\` (${a.upstream}).`)
		lines.push('')
	}
	const gaps = result.iterations.flatMap((it) =>
		it.coverage.map((gap) => `- ${it.iteration}-${it.app}: \`${gap.area}\` ${gap.reason}`),
	)
	if (gaps.length > 0)
		lines.push(
			'**Partial coverage:** these flows did not run, so nothing in them was compared.',
			'',
			...gaps,
			'',
		)
	for (const it of result.iterations)
		lines.push(`### ${it.iteration}-${it.app}: ${it.maestro}`, '', it.detail, '')
	if (result.stability)
		lines.push(
			`**Stability (upstream against upstream):** ${result.stability.stable ? 'stable' : 'not stable'}`,
			'',
			...result.stability.problems.map((p) => `- ${p}`),
			'',
		)
	if (result.detections)
		lines.push(
			'| Deliberate change | Caught | Evidence |',
			'|---|---|---|',
			...result.detections.map(
				(d) =>
					`| ${d.mutation} | ${d.detected ? 'yes' : 'no'} | ${d.evidence.replaceAll('|', '\\|')} |`,
			),
			'',
		)
	if (result.compared) {
		const counts = screenshotCounts(result.screenshots)
		lines.push(
			`**Screenshots:** ${result.screenshots.length} pairs: ${statuses.map((s) => `${counts[s]} ${s}`).join(', ')}; ${counts.accepted} accepted.`,
			'',
		)
	}
	if (result.requests) {
		lines.push(
			'**Requests:**',
			'',
			'| Flow | Only upstream | Only rewrite | Count differs | Unstable |',
			'|---|---|---|---|---|',
		)
		for (const [flow, diff] of Object.entries(result.requests.flows))
			lines.push(
				`| ${flow} | ${diff.onlyUpstream.length} | ${diff.onlyRewrite.length} | ${diff.countMismatch.length} | ${diff.unstable.length} |`,
			)
		for (const issue of result.requests.headers.issues) lines.push(`- ${issue}`)
		lines.push('')
	}
	return lines.join('\n')
}
