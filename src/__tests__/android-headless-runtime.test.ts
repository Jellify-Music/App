import { describe, expect, it } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..', '..')

function read(path: string): string {
	return readFileSync(join(root, path), 'utf8').replace(/\s+/g, ' ')
}

function readInstalled(pkg: string, path: string): string {
	const store = join(root, 'node_modules', '.bun')
	const dir = readdirSync(store).find((name) => name.startsWith(`${pkg}@`))!
	return read(join('node_modules', '.bun', dir, 'node_modules', pkg, path))
}

const runtime = 'android/src/main/java/com/margelo/nitroui/runtime'

describe('Android start without the Activity', () => {
	it('starts the runtime from the player core when a service asks for JavaScript', () => {
		const host = read(
			'node_modules/nitro-ui-player/android/src/main/java/com/margelo/nitro/nitroplayer/NitroPlayerHost.kt',
		)
		expect(host).toMatch(
			/fun startJsRuntimeIfNeeded\(context: Context\) = HeadlessRuntime\.start\(context\)/,
		)
	})

	it('runs the bundle only when no runtime is running and hands it to the next Activity', () => {
		const headless = readInstalled('nitro-ui-runtime', `${runtime}/HeadlessRuntime.kt`)
		expect(headless).toMatch(/AndroidHost\.attachApplication\(application\)/)
		expect(headless).toMatch(/OTABootCoordinator\.provider\?\.resolveBundle\(BUNDLE_ASSET\)/)
		const activity = readInstalled('nitro-ui-runtime', `${runtime}/NitroActivity.kt`)
		expect(activity).toMatch(/HeadlessRuntime\.take\(\)/)
	})

	it('lets the Application choose the bundle and initialises storage before any Activity', () => {
		const application = read('android/app/src/main/java/com/jellify/MainApplication.kt')
		expect(application).toMatch(/NitroActivity\.otaBundleProvider = StoredOtaBundle\(this\)/)
		expect(application).toMatch(/StorageModule\.initialize\(/)
	})
})
