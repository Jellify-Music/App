import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('entry module', () => {
	it('loads the NitroUI renderer, which installs the runtime globals, before the console override', () => {
		const source = readFileSync(join(import.meta.dir, '..', 'index.tsx'), 'utf8')
		const imports = [...source.matchAll(/^import .*?'([^']+)'$/gm)].map((match) => match[1])
		expect(imports.indexOf('nitro-ui-renderer')).toBe(0)
		expect(imports.indexOf('./utils/console-override')).toBeGreaterThan(0)
	})

	it('installs the global error handler right after the renderer, before Sentry and any other module', () => {
		const source = readFileSync(join(import.meta.dir, '..', 'index.tsx'), 'utf8')
		const imports = [...source.matchAll(/^import .*?'([^']+)'$/gm)].map((match) => match[1])
		expect(imports.indexOf('./utils/logging/installGlobalErrorHandler')).toBe(1)
		expect(imports.indexOf('./utils/logging/sentry')).toBeGreaterThan(1)
	})
})
