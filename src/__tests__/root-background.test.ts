import { describe, expect, it, mock } from 'bun:test'
import { join } from 'node:path'

const modules = join(import.meta.dir, '..', '..', 'node_modules')
const renderer = join(modules, 'nitro-ui-renderer', 'src')
const unistyles = join(modules, 'unistyles', 'src')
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
	Window: class {
		addOnClosedListener() {}
	},
}

mock.module('nitro-ui-runtime', () => ({}))
mock.module(join(renderer, 'renderRoot.ts'), () => ({ renderRoot: () => {} }))
mock.module(join(renderer, 'hybrids.ts'), () => hybrids)
let nitroRegisterApp: (app: unknown) => void = () => {}
mock.module('nitro-ui-renderer', () => ({
	...hybrids,
	renderRoot: () => {},
	registerApp: (app: unknown) => nitroRegisterApp(app),
}))
nitroRegisterApp = (await import(join(renderer, 'registerApp.ts'))).registerApp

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

	it("Unistyles', which src/index.tsx calls, does the same", async () => {
		expect(await registerRootWith(join(unistyles, 'components', 'root.ts'))).toEqual([])
	})
})
