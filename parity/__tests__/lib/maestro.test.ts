import { describe, expect, it } from 'bun:test'
import { classify, deviceNotFound, scanOutput } from '../../lib/maestro'

describe('scanOutput', () => {
	it('fails on assertion lines even when Maestro exited 0', () => {
		expect(
			scanOutput('Launch app... COMPLETED\nAssertion is false: "Allow" is visible\n'),
		).toEqual({
			failed: true,
			failedStep: 'Assertion is false: "Allow" is visible',
		})
	})

	it('fails on the first step ending in FAILED', () => {
		const log =
			'Run flows/setup/flow.yaml... COMPLETED\nTap on id: home-tab-button... FAILED\nRun x... FAILED'
		expect(scanOutput(log).failedStep).toBe('Tap on id: home-tab-button... FAILED')
	})

	it('passes clean output', () => {
		expect(scanOutput('Launch app... COMPLETED\n')).toEqual({ failed: false, failedStep: null })
	})
})

describe('classify', () => {
	it('puts a crash before an assertion failure', () => {
		const outcome = classify({
			exit: 1,
			failedStep: 'x... FAILED',
			crash: 'FATAL EXCEPTION: main',
			anr: '',
		})
		expect(outcome.result).toBe('crash')
		expect(outcome.detail).toContain('First failing Maestro step: `x... FAILED`')
	})

	it('treats an ANR as a crash', () => {
		expect(classify({ exit: 0, failedStep: null, crash: '', anr: 'am_anr' }).result).toBe(
			'crash',
		)
	})

	it('reports a failed step without a crash as an assertion', () => {
		const outcome = classify({ exit: 1, failedStep: null, crash: '', anr: '' })
		expect(outcome.result).toBe('assertion')
		expect(outcome.detail).toContain('maestro exited 1')
	})

	it('passes a clean run', () => {
		expect(classify({ exit: 0, failedStep: null, crash: '', anr: '' })).toEqual({
			result: 'passed',
			failedStep: null,
			detail: 'All Maestro steps passed with no crash or ANR.',
		})
	})
})

describe('deviceNotFound', () => {
	it('spots Maestro giving up on a missing device', () => {
		expect(
			deviceNotFound('\nDevice emulator-5586 was requested, but it is not connected.\n'),
		).toBe(true)
	})

	it('spots Maestro losing an emulator reached through its adbd port', () => {
		expect(
			deviceNotFound(
				'Exception in thread "Thread-5" maestro.DeviceUnreachableException: Device localhost:5589 is unreachable during \'shell: pm list packages\'\n',
			),
		).toBe(true)
	})

	it('ignores a normal run', () => {
		expect(deviceNotFound('Running on emulator-5586\n > Flow parity-flow-full\n')).toBe(false)
	})
})
