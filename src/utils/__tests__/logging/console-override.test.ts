import { describe, expect, it, mock } from 'bun:test'

mock.module('../../../configs/config', () => ({ IS_MAESTRO_BUILD: false }))

const methods = [
	'log',
	'info',
	'debug',
	'trace',
	'table',
	'group',
	'groupCollapsed',
	'groupEnd',
	'warn',
	'error',
] as const

describe('console override', () => {
	it('keeps console untouched in development', async () => {
		Object.assign(globalThis, { __DEV__: true })
		const before = methods.map((method) => console[method])
		await import('../../console-override')
		expect(methods.map((method) => console[method])).toEqual(before)
	})

	it('replaces every method with a no-op in production', async () => {
		Object.assign(globalThis, { __DEV__: false })
		const { initializeConsoleOverride } = await import('../../console-override')
		initializeConsoleOverride()
		for (const method of methods) {
			expect(console[method].toString()).toBe('() => {}')
		}
	})
})
