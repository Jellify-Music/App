import { describe, expect, it } from 'bun:test'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { collectYamlFiles, flowStatuses, prepareMaestro, rewriteAppId } from '../../lib/flows'

const MAESTRO_ROOT = path.join(import.meta.dir, '..', '..', '..', 'maestro')

describe('rewriteAppId', () => {
	it('rewrites the appId line and keeps its spacing', () => {
		expect(rewriteAppId('appId:  com.cosmonautical.jellify\n---\n- launchApp', 'x.y')).toBe(
			'appId:  x.y\n---\n- launchApp',
		)
	})

	it('leaves other lines alone', () => {
		const yaml = 'appId: a\n---\n- tapOn:\n    id: "appId: b"\n'
		expect(rewriteAppId(yaml, 'c')).toBe('appId: c\n---\n- tapOn:\n    id: "appId: b"\n')
	})
})

describe('prepareMaestro', () => {
	it('copies every flow with the app id and writes parity-flow-full.yaml', () => {
		const target = path.join(mkdtempSync(path.join(tmpdir(), 'parity-')), 'maestro')
		const flow = prepareMaestro({
			source: MAESTRO_ROOT,
			target,
			appId: 'com.cosmonautical.jellify.nitro',
			controlUrl: 'http://127.0.0.1:9997',
		})
		expect(flow).toBe(path.join(target, 'parity-flow-full.yaml'))
		const files = collectYamlFiles(target)
		expect(files.length).toBe(collectYamlFiles(MAESTRO_ROOT).length + 1)
		for (const file of files)
			expect(readFileSync(file, 'utf8').split('\n')[0]).toMatch(
				/^appId:\s+com\.cosmonautical\.jellify\.nitro$/,
			)
		expect(readFileSync(flow, 'utf8')).toContain('http://127.0.0.1:9997/__parity/mark')
	})
})

describe('flowStatuses', () => {
	const areas = ['setup', 'home', 'player']

	it('marks the last reached area as failed when the run failed', () => {
		expect(flowStatuses(areas, ['setup', 'home'], false)).toEqual({
			setup: 'passed',
			home: 'failed',
			player: 'skipped',
		})
	})

	it('passes every area once end was reached', () => {
		expect(flowStatuses(areas, [...areas, 'end'], true)).toEqual({
			setup: 'passed',
			home: 'passed',
			player: 'passed',
		})
	})

	it('skips everything when Maestro never ran', () => {
		expect(flowStatuses(areas, [], false)).toEqual({
			setup: 'skipped',
			home: 'skipped',
			player: 'skipped',
		})
	})
})
