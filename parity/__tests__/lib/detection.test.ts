import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PNG } from 'pngjs'
import { compareAreas } from '../../lib/areas'
import { detectMutations } from '../../lib/detection'
import { applyMutations, MUTATIONS } from '../../mutations'
import type { RequestRecord } from '../../proxy'
import { diffRequests } from '../../requests-diff'
import { diffScreens } from '../../screens-diff'

const record = (flow: string, path: string, query: [string, string][]): RequestRecord => ({
	seq: 1,
	ts: '',
	app: '',
	iteration: 1,
	flow,
	method: 'GET',
	path,
	query,
	status: 200,
	durationMs: 1,
	reqBytes: 0,
	resBytes: 0,
	contentType: null,
	client: null,
})

const home = (limit: string) => [
	record('home', '/Items', [
		['Limit', limit],
		['SortBy', 'DatePlayed'],
	]),
	record('home', '/Items/Latest', [['Limit', '20']]),
]

function screenshotDir(root: string, name: string, offset: number) {
	const image = new PNG({ width: 40, height: 80 })
	image.data.fill(255)
	for (let y = 10 + offset; y < 30 + offset; y++)
		for (let x = 5; x < 35; x++) image.data.set([0, 0, 0, 255], (y * 40 + x) * 4)
	const dir = path.join(root, name, 'home', 'home_initial_screen')
	mkdirSync(dir, { recursive: true })
	writeFileSync(path.join(dir, '1.png'), PNG.sync.write(image))
	return path.join(root, name)
}

describe('deliberate changes', () => {
	const root = mkdtempSync(path.join(tmpdir(), 'parity-detect-'))
	const names = MUTATIONS.map((m) => m.name)
	const identical = {
		areas: compareAreas(
			{ flows: { home: 'passed' }, steps: {} },
			{ flows: { home: 'passed' }, steps: {} },
		),
		screenshots: diffScreens({
			upstream: screenshotDir(root, 'u1', 0),
			rewrite: screenshotDir(root, 'r1', 0),
			diffDir: path.join(root, 'diffs-same'),
		}),
		requests: diffRequests({ upstream: home('50'), rewrite: home('50') }),
	}

	it('catches none of them when the two runs are the same', () => {
		expect(detectMutations(identical, names).map((d) => d.detected)).toEqual([
			false,
			false,
			false,
		])
	})

	it('catches a renamed testID as an area that fails where upstream passes', () => {
		const areas = compareAreas(
			{ flows: { home: 'passed' }, steps: {} },
			{
				flows: { home: 'failed' },
				steps: { home: 'Assertion is false: id: recently-played-0 is visible... FAILED' },
			},
		)
		const [testid] = detectMutations({ ...identical, areas }, ['testid'])
		expect(testid).toEqual({
			mutation: 'testid',
			detected: true,
			evidence:
				'home: upstream passed, rewrite failed: Assertion is false: id: recently-played-0 is visible',
		})
	})

	it('ignores areas and screenshots outside Home', () => {
		const areas = compareAreas(
			{ flows: { library: 'passed' }, steps: {} },
			{ flows: { library: 'failed' }, steps: { library: 'x' } },
		)
		const screenshots = diffScreens({
			upstream: screenshotDir(root, 'u3', 0),
			rewrite: screenshotDir(root, 'r3', 6),
			diffDir: path.join(root, 'diffs-other'),
		}).map((p) => ({ ...p, path: 'library/library_screen' }))
		expect(
			detectMutations({ ...identical, areas, screenshots }, ['testid', 'move']).map(
				(d) => d.detected,
			),
		).toEqual([false, false])
	})

	it('catches a changed limit as the same request with another Limit under the home flow', () => {
		const requests = diffRequests({ upstream: home('50'), rewrite: home('40') })
		const [limit] = detectMutations({ ...identical, requests }, ['limit'])
		expect(limit!.detected).toBe(true)
		expect(limit!.evidence).toBe(
			'home: upstream GET /Items?Limit=50&SortBy=DatePlayed, rewrite GET /Items?Limit=40&SortBy=DatePlayed',
		)
	})

	it('does not count an unrelated request difference as a changed limit', () => {
		const requests = diffRequests({
			upstream: home('50'),
			rewrite: [...home('50'), record('home', '/Extra', [])],
		})
		expect(detectMutations({ ...identical, requests }, ['limit'])[0]!.detected).toBe(false)
	})

	it('catches a moved element as a different screenshot with an overlay', () => {
		const screenshots = diffScreens({
			upstream: screenshotDir(root, 'u2', 0),
			rewrite: screenshotDir(root, 'r2', 6),
			diffDir: path.join(root, 'diffs-moved'),
		})
		const [move] = detectMutations({ ...identical, screenshots }, ['move'])
		expect(move!.detected).toBe(true)
		expect(move!.evidence).toContain('home/home_initial_screen #1')
	})
})

describe('applyMutations', () => {
	const sources: Record<string, string> = {
		'src/components/Home/components/recently-played.tsx':
			"testID={`recently-played-${index}`}\n<XStack\n\t\t\t\tmarginHorizontal='2'\n>",
		'src/configs/querying/index.config.ts': 'enum A {\n\tRecents = 50,\n}',
	}
	const checkout = () => {
		const dir = mkdtempSync(path.join(tmpdir(), 'parity-mutate-'))
		for (const [file, text] of Object.entries(sources)) {
			mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
			writeFileSync(path.join(dir, file), text)
		}
		return dir
	}

	it('applies all three changes', () => {
		const dir = checkout()
		expect(applyMutations(dir)).toEqual(['testid', 'limit', 'move'])
		const tsx = readFileSync(
			path.join(dir, 'src/components/Home/components/recently-played.tsx'),
			'utf8',
		)
		expect(tsx).toContain('recently-played-item-${index}')
		expect(tsx).toContain('marginTop={24}')
		expect(
			readFileSync(path.join(dir, 'src/configs/querying/index.config.ts'), 'utf8'),
		).toContain('Recents = 40')
	})

	it('accepts an upstream copy that has its own maestro folder', () => {
		const dir = checkout()
		mkdirSync(path.join(dir, 'maestro'))
		expect(applyMutations(dir)).toEqual(['testid', 'limit', 'move'])
	})

	it('refuses a Re-Jellify checkout', () => {
		const dir = checkout()
		mkdirSync(path.join(dir, 'parity'))
		writeFileSync(path.join(dir, 'parity', 'run.ts'), '')
		expect(() => applyMutations(dir)).toThrow('not a copy of the upstream checkout')
	})

	it('refuses a checkout the change does not match exactly once', () => {
		const dir = checkout()
		writeFileSync(path.join(dir, 'src/configs/querying/index.config.ts'), 'enum A {}')
		expect(() => applyMutations(dir, ['limit'])).toThrow('expected exactly one match')
	})
})
