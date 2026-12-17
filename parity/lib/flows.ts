import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { applyOverrides, type Override } from './overrides'
import path from 'node:path'

export const FLOW_REF = /^\s*(?:-\s*)?(?:runFlow|file):\s*(['"]?)([^\s'"]+\.ya?ml)\1\s*$/
const AREA_RUN_FLOW = /^(\s*)-\s*runFlow:\s*flows\/([^/\s]+)\/flow\.yaml\s*$/
const APP_ID = /^(appId:\s*)\S+[ \t]*$/gm

export function collectYamlFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true })
		.flatMap((entry) => {
			const fullPath = path.join(dir, entry.name)
			if (entry.isDirectory()) return collectYamlFiles(fullPath)
			return /\.ya?ml$/.test(entry.name) ? [fullPath] : []
		})
		.sort()
}

export function extractFlowRefs(yaml: string) {
	return yaml.split('\n').flatMap((text, index) => {
		const match = text.match(FLOW_REF)
		return match ? [{ ref: match[2]!, line: index + 1 }] : []
	})
}

export function rewriteAppId(yaml: string, appId: string) {
	return yaml.replace(APP_ID, `$1${appId}`)
}

export function flowAreas(flowFull: string) {
	return flowFull.split('\n').flatMap((line) => {
		const match = line.match(AREA_RUN_FLOW)
		return match ? [match[2]!] : []
	})
}

export function markStep(indent: string, controlUrl: string, flow: string) {
	return `${indent}- evalScript: "\${http.post('${controlUrl}/__parity/mark', { body: '${flow}' })}"`
}

/**
 * `flow-full.yaml` with a proxy mark before each area flow and one `end` mark after the last,
 * keeping only the areas in `only` when given.
 */
export function parityFlowFull(flowFull: string, controlUrl: string, only?: readonly string[]) {
	const lines = flowFull.split('\n')
	const out: string[] = []
	let lastIndent: string | undefined
	let lastIndex = -1
	for (const line of lines) {
		const match = line.match(AREA_RUN_FLOW)
		if (match) {
			const [, indent, area] = match
			if (only && !only.includes(area!)) continue
			out.push(markStep(indent!, controlUrl, area!))
			out.push(line)
			lastIndent = indent
			lastIndex = out.length
			continue
		}
		out.push(line)
	}
	if (lastIndent !== undefined) out.splice(lastIndex, 0, markStep(lastIndent, controlUrl, 'end'))
	return out.join('\n')
}

/** Copies `maestro/` for one app, with every `appId:` set to that app's id and the port-only overrides applied. */
export function prepareMaestro(options: {
	source: string
	target: string
	appId: string
	controlUrl: string
	only?: readonly string[]
	overrides?: readonly Override[]
}) {
	const { source, target, appId, controlUrl, only, overrides = [] } = options
	rmSync(target, { recursive: true, force: true })
	mkdirSync(path.dirname(target), { recursive: true })
	cpSync(source, target, { recursive: true })
	for (const file of collectYamlFiles(target)) {
		const yaml = readFileSync(file, 'utf8')
		const rewritten = applyOverrides(
			rewriteAppId(yaml, appId),
			path.relative(target, file),
			overrides,
		)
		if (rewritten !== yaml) writeFileSync(file, rewritten)
	}
	const full = readFileSync(path.join(target, 'flow-full.yaml'), 'utf8')
	const flowPath = path.join(target, 'parity-flow-full.yaml')
	writeFileSync(flowPath, parityFlowFull(full, controlUrl, only))
	return flowPath
}

export type FlowStatus = 'passed' | 'failed' | 'known-failure' | 'skipped'

/**
 * Status per area from the marks Maestro posted: an area whose next mark was reached passed,
 * the last area reached failed unless the whole run passed, and the rest never ran.
 */
export function flowStatuses(areas: readonly string[], marks: readonly string[], passed: boolean) {
	const statuses: Record<string, FlowStatus> = {}
	for (const area of areas) {
		const index = marks.indexOf(area)
		if (index === -1) statuses[area] = 'skipped'
		else if (index < marks.length - 1 || passed) statuses[area] = 'passed'
		else statuses[area] = 'failed'
	}
	return statuses
}
