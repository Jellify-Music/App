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
		devServer: { images: new Map() },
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
	it('registers the exact font bytes without a per-byte array literal', async () => {
		const code = await devFontModuleCode()
		expect(code).not.toContain('new Uint8Array([')

		const registered: { name: string; data: ArrayBuffer }[] = []
		const body = code
			.replace(/^import \{ Fonts \} from 'nitro-ui-renderer\/hybrids';$/m, '')
			.replace(/^export default (.*);$/m, 'return $1;')
		const name = new Function('Fonts', body)({
			registerFont: (fontName: string, data: ArrayBuffer) =>
				registered.push({ name: fontName, data }),
		})

		expect(registered).toHaveLength(1)
		expect(registered[0]!.name).toBe(name)
		expect(Buffer.from(registered[0]!.data).equals(readFileSync(fontPath))).toBe(true)
	})
})
