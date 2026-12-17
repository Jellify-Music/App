import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { formatSeconds, readStamps, stampsFromCommands } from '../../lib/timestamps'

const start = (name: string, timestamp: number) => ({
	command: { startRecordingCommand: { path: name } },
	metadata: { status: 'COMPLETED', timestamp },
})
const shot = (name: string, timestamp: number, status = 'COMPLETED') => ({
	command: { takeScreenshotCommand: { path: name } },
	metadata: { status, timestamp },
})

describe('stampsFromCommands', () => {
	it('measures from the start of the recording and numbers repeats in execution order', () => {
		const stamps = stampsFromCommands(
			[
				{
					dir: 'a',
					entries: [
						shot('screenshots/album/album_screen', 1_065_000),
						start('full_test_suite', 1_000_000),
						shot('screenshots/album/album_screen', 1_120_500),
						shot('screenshots/home/gone', 1_130_000, 'FAILED'),
					],
				},
			],
			(dir, name) => `${dir}/${name}.mp4`,
		)
		expect(stamps.get('album/album_screen#1')).toEqual({
			video: 'a/full_test_suite.mp4',
			seconds: 65,
		})
		expect(stamps.get('album/album_screen#2')).toEqual({
			video: 'a/full_test_suite.mp4',
			seconds: 120.5,
		})
		expect(stamps.has('home/gone#1')).toBe(false)
	})

	it('continues numbering into a later run folder with its own recording', () => {
		const stamps = stampsFromCommands(
			[
				{
					dir: 'b',
					entries: [
						start('continued_test_suite_1', 5_000),
						shot('screenshots/x/y', 9_000),
					],
				},
				{
					dir: 'a',
					entries: [start('full_test_suite', 0), shot('screenshots/x/y', 2_000)],
				},
			],
			(dir, name) => `${dir}/${name}.mp4`,
		)
		expect(stamps.get('x/y#1')).toEqual({ video: 'a/full_test_suite.mp4', seconds: 2 })
		expect(stamps.get('x/y#2')).toEqual({ video: 'b/continued_test_suite_1.mp4', seconds: 4 })
	})

	it('leaves screenshots taken outside a recording without a stamp', () => {
		const stamps = stampsFromCommands(
			[{ dir: 'a', entries: [shot('screenshots/x/y', 1)] }],
			() => null,
		)
		expect(stamps.size).toBe(0)
	})
})

describe('readStamps', () => {
	it('reads command logs and finds the recording next to them', () => {
		const run = mkdtempSync(path.join(tmpdir(), 'parity-stamps-'))
		const folder = path.join(run, 'debug-output', '.maestro', 'tests', 't')
		mkdirSync(folder, { recursive: true })
		mkdirSync(path.join(folder, 'startRecording'))
		writeFileSync(path.join(folder, 'startRecording', 'full_test_suite.mp4'), '')
		writeFileSync(
			path.join(folder, 'commands.json'),
			JSON.stringify([start('full_test_suite', 1000), shot('screenshots/a/b', 4500)]),
		)
		writeFileSync(path.join(folder, 'commands-broken.json'), '{')
		const stamps = readStamps(run, path.dirname(run))
		expect(stamps.get('a/b#1')).toEqual({
			video: path.join(
				path.basename(run),
				'debug-output/.maestro/tests/t/startRecording/full_test_suite.mp4',
			),
			seconds: 3.5,
		})
	})
})

describe('formatSeconds', () => {
	it('formats minutes and seconds', () => {
		expect(formatSeconds(83.4)).toBe('1:23')
		expect(formatSeconds(5)).toBe('0:05')
	})
})
