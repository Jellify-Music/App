import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PNG } from 'pngjs'
import { isCompletePng, watchScreenshots } from '../../lib/captures'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const png = (width: number) => PNG.sync.write(new PNG({ width, height: 1 }))

describe('watchScreenshots', () => {
	it('keeps every complete capture of a screenshot that is overwritten', async () => {
		const dir = mkdtempSync(path.join(tmpdir(), 'parity-captures-'))
		const output = path.join(dir, 'debug-output', '.maestro', 'tests', 't', 'flow')
		const album = path.join(
			output,
			'takeScreenshot',
			'screenshots',
			'album',
			'album_screen.png',
		)
		mkdirSync(path.dirname(album), { recursive: true })
		mkdirSync(path.join(output, 'screenshots'), { recursive: true })
		writeFileSync(path.join(output, 'screenshots', 'step-005-runFlow.png'), png(9))
		const stop = watchScreenshots(dir, 20)
		writeFileSync(album, '')
		await sleep(80)
		writeFileSync(album, png(1))
		await sleep(80)
		writeFileSync(album, png(2))
		const copy = path.join(dir, 'screenshots', 'album', 'album_screen.png')
		mkdirSync(path.dirname(copy), { recursive: true })
		writeFileSync(copy, png(3))
		const home = path.join(
			output,
			'takeScreenshot',
			'screenshots',
			'home',
			'home_initial_screen.png',
		)
		mkdirSync(path.dirname(home), { recursive: true })
		writeFileSync(home, png(4))
		const continued = path.join(
			dir,
			'debug-output',
			'.maestro',
			'tests',
			't2',
			'continue',
			'takeScreenshot',
			'screenshots',
			'album',
			'album_screen.png',
		)
		mkdirSync(path.dirname(continued), { recursive: true })
		writeFileSync(continued, png(5))
		expect(stop()).toBe(4)
		const width = (file: string) =>
			PNG.sync.read(readFileSync(path.join(dir, 'captures', file))).width
		expect(width('album/album_screen/1.png')).toBe(1)
		expect(width('album/album_screen/2.png')).toBe(2)
		expect(width('home/home_initial_screen/1.png')).toBe(4)
		expect(width('album/album_screen/3.png')).toBe(5)
	})
})

describe('isCompletePng', () => {
	it('needs the IEND chunk', () => {
		const bytes = png(1)
		expect(isCompletePng(bytes)).toBe(true)
		expect(isCompletePng(bytes.subarray(0, bytes.length - 12))).toBe(false)
		expect(isCompletePng(new Uint8Array())).toBe(false)
	})
})
