import { describe, expect, it } from 'bun:test'
import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '../../../../..')
const fontPath = realpathSync(
	resolve(
		root,
		'node_modules/@nitro-ui-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf',
	),
)
const harness = createRequire(
	realpathSync(resolve(root, 'node_modules/nitro-ui-harness/package.json')),
)

type Load = (this: object, id: string) => Promise<{ code: string } | null>

async function devFontModuleCode() {
	const { nativeAssets } = await import(harness.resolve('nitro-ui-bundler/internal'))
	const plugin = nativeAssets(resolve(root, 'src/index.tsx'), {
		devServer: { images: new Map(), fonts: new Map() },
	})
	const context = {
		addWatchFile() {},
		error: (message: string) => Promise.reject(new Error(message)),
	}
	const load = plugin.load as Load
	const reexport = await load.call(context, fontPath)
	const moduleId = JSON.parse(reexport!.code.match(/from (".*");/)![1]!) as string
	return (await load.call(context, moduleId))!.code
}

describe('icon font in a dev bundle', () => {
	// Hermes took 12 to 31 s to evaluate the 1.3 MB font inlined as an array literal with one element per byte (#633).
	it('downloads the font from the dev server instead of inlining its bytes', async () => {
		const code = await devFontModuleCode()
		expect(code).not.toContain('new Uint8Array([')
		expect(code.length).toBeLessThan(readFileSync(fontPath).length / 100)
		expect(code).toContain('/assets/')
		expect(code).toContain('Fonts.registerFont(')
	})
})
