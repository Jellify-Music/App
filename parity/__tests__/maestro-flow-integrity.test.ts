import { describe, expect, it } from 'bun:test'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { collectYamlFiles, extractFlowRefs, flowAreas, parityFlowFull } from '../lib/flows'
import { compareTrees, hashTree, type Lock } from '../sync-maestro'
import upstream from '../upstream.json'

const MAESTRO_ROOT = path.join(import.meta.dir, '..', '..', 'maestro')

describe('maestro flow integrity', () => {
	const yamlFiles = collectYamlFiles(MAESTRO_ROOT)

	it('finds maestro flow files', () => {
		expect(yamlFiles.length).toBeGreaterThan(0)
	})

	it('every runFlow reference points to a file that exists', () => {
		const brokenRefs = yamlFiles.flatMap((yamlFile) =>
			extractFlowRefs(fs.readFileSync(yamlFile, 'utf-8'))
				.filter(({ ref }) => !fs.existsSync(path.resolve(path.dirname(yamlFile), ref)))
				.map(
					({ ref, line }) =>
						`${path.relative(MAESTRO_ROOT, yamlFile)}:${line} → ${ref} (missing)`,
				),
		)

		expect(brokenRefs).toEqual([])
	})

	it('the CI entry point flow exists', () => {
		expect(fs.existsSync(path.join(MAESTRO_ROOT, 'flow-full.yaml'))).toBe(true)
	})

	it('maestro/ is the unedited upstream copy recorded in maestro.lock.json', () => {
		const lock: Lock = JSON.parse(
			fs.readFileSync(path.join(import.meta.dir, '..', 'maestro.lock.json'), 'utf8'),
		)
		expect(lock.sha).toBe(upstream.sha)
		expect(compareTrees(lock.files, hashTree(MAESTRO_ROOT))).toEqual([])
	})
})

describe('parity-flow-full.yaml', () => {
	const original = fs.readFileSync(path.join(MAESTRO_ROOT, 'flow-full.yaml'), 'utf8')
	const generated = parityFlowFull(original, 'http://127.0.0.1:8097')
	const marks = generated.split('\n').filter((line) => line.includes('/__parity/mark'))

	it('keeps every original line in order', () => {
		const kept = generated.split('\n').filter((line) => !line.includes('/__parity/mark'))
		expect(kept).toEqual(original.split('\n'))
	})

	it('adds exactly one mark per runFlow plus end', () => {
		const areas = flowAreas(original)
		expect(areas).toEqual([
			'setup',
			'home',
			'player',
			'quick-actions',
			'library',
			'search',
			'discover',
			'settings',
		])
		expect(marks.map((line) => line.match(/body: '([^']+)'/)![1])).toEqual([...areas, 'end'])
	})

	it('puts each mark right before its runFlow and end right after the last one', () => {
		const lines = generated.split('\n')
		for (const area of flowAreas(original)) {
			const index = lines.indexOf(`- runFlow: flows/${area}/flow.yaml`)
			expect(lines[index - 1]).toBe(
				`- evalScript: "\${http.post('http://127.0.0.1:8097/__parity/mark', { body: '${area}' })}"`,
			)
		}
		const last = lines.indexOf('- runFlow: flows/settings/flow.yaml')
		expect(lines[last + 1]).toContain("body: 'end'")
	})

	it('parses as YAML with the same steps plus the marks', () => {
		const [, steps] = generated.split('---\n')
		const parsed = Bun.YAML.parse(steps!) as unknown[]
		const originalSteps = Bun.YAML.parse(original.split('---\n')[1]!) as unknown[]
		const isMark = (step: unknown) =>
			typeof step === 'object' && step !== null && 'evalScript' in step
		expect(parsed.filter((step) => !isMark(step))).toEqual(originalSteps)
		expect(parsed.filter(isMark)[1]).toEqual({
			evalScript: "${http.post('http://127.0.0.1:8097/__parity/mark', { body: 'home' })}",
		})
		expect(parsed.filter(isMark)).toHaveLength(9)
	})

	it('keeps only the selected areas', () => {
		const only = parityFlowFull(original, 'http://127.0.0.1:8097', ['setup', 'home'])
		expect(flowAreas(only)).toEqual(['setup', 'home'])
		expect(only).toContain('- startRecording: full_test_suite')
		expect(only).toContain('- stopRecording')
	})
})
