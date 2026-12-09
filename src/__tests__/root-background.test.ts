import { describe, expect, it, mock } from 'bun:test'
import { join } from 'node:path'

const modules = join(import.meta.dir, '..', '..', 'node_modules')
const renderer = join(modules, 'nitro-ui-renderer', 'src')
const uniwind = join(modules, 'uniwind', 'src')
const backgrounds: (number | undefined)[] = []
let onSceneCreated: ((scene: unknown) => unknown) | undefined

const hybrids = {
	Application: {
		registerRoot: (callback: (scene: unknown) => unknown) => {
			onSceneCreated = callback
		},
	},
	ViewController: class {
		view = {
			setBackgroundColor: (color?: number) => backgrounds.push(color),
			getFrame: () => ({ width: 0, height: 0 }),
			safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 },
		}
		addOnSizeChangedListener() {}
		addOnSafeAreaInsetsChangedListener() {}
	},
	Window: class {},
}

mock.module('nitro-ui-runtime', () => ({}))
mock.module(join(renderer, 'renderRoot.ts'), () => ({ renderRoot: () => {} }))
mock.module(join(renderer, 'hybrids.ts'), () => hybrids)
mock.module('nitro-ui-renderer', () => ({ ...hybrids, renderRoot: () => {} }))
mock.module(join(uniwind, 'core', 'index.ts'), () => ({
	Uniwind: { updateInsets: () => {}, syncColorScheme: () => {} },
}))
mock.module(join(uniwind, 'platforms', 'nitro-ui', 'host.ts'), () => ({ updateWindow: () => {} }))

async function registerRootWith(file: string) {
	backgrounds.length = 0
	onSceneCreated = undefined
	const { registerApp } = await import(file)
	registerApp(() => null)
	const created = onSceneCreated as ((scene: unknown) => unknown) | undefined
	created?.({})
	expect(created).toBeDefined()
	return backgrounds
}

describe('registerApp', () => {
	it("NitroUI's leaves the root view background to the platform, so a dark cold start is not white", async () => {
		expect(await registerRootWith(join(renderer, 'registerApp.ts'))).toEqual([])
	})

	it("Uniwind's, which the app's nitro-ui-renderer import resolves to, does the same", async () => {
		expect(
			await registerRootWith(join(uniwind, 'components', 'nitro-ui', 'renderRoot.ts')),
		).toEqual([])
	})
})
