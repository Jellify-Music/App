import { describe, expect, it } from 'bun:test'
import { adbdPort, eventLines, fatalBlocks } from '../../lib/android'

const APP = 'com.cosmonautical.jellify'

describe('fatalBlocks', () => {
	it('keeps FATAL blocks of the app and drops other processes', () => {
		const log = [
			'E AndroidRuntime: FATAL EXCEPTION: main',
			'E AndroidRuntime: Process: com.android.other, PID: 1',
			'E AndroidRuntime: java.lang.Error: other',
			'E AndroidRuntime: FATAL EXCEPTION: main',
			`E AndroidRuntime: Process: ${APP}, PID: 2`,
			'E AndroidRuntime: java.lang.Error: ours',
		].join('\n')
		expect(fatalBlocks(log, APP)).toBe(
			[
				'E AndroidRuntime: FATAL EXCEPTION: main',
				`E AndroidRuntime: Process: ${APP}, PID: 2`,
				'E AndroidRuntime: java.lang.Error: ours',
				'',
			].join('\n'),
		)
	})

	it('keeps blocks without a Process line', () => {
		const log = 'E ReactNativeJS: FATAL EXCEPTION: mqt_js\nE ReactNativeJS: Error: boom'
		expect(fatalBlocks(log, APP)).toBe(`${log}\n`)
	})

	it('finds nothing in a clean log', () => {
		expect(fatalBlocks('I ActivityManager: Start proc', APP)).toBe('')
	})
})

describe('eventLines', () => {
	it('matches crash and ANR events for the app', () => {
		const events = `I am_crash: [123,0,${APP},1,java.lang.Error]\nI am_anr: [0,1,other,1]`
		expect(eventLines(events, 'am_crash', APP)).toContain('am_crash')
		expect(eventLines(events, 'am_anr', APP)).toBe('')
	})
})

describe('adbdPort', () => {
	it('is the console port + 1 for a local emulator', () => {
		expect(adbdPort('emulator-5586')).toBe(5587)
	})

	it('is the forwarded port itself for a tunnelled emulator', () => {
		expect(adbdPort('127.0.0.1:15033')).toBe(15033)
	})

	it('is undefined for a physical device', () => {
		expect(adbdPort('RZCW30KE1NB')).toBeUndefined()
	})
})
