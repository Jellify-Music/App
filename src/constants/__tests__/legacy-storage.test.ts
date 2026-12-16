import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..', '..', '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

describe('1.x storage migration', () => {
	it('copies to the file nitro-mmkv opens for the default instance', () => {
		const mmkv = read('node_modules/nitro-mmkv/cpp/HybridMMKV.cpp')
		expect(mmkv).toContain('std::string identifier = "nitro-ui-storage-";')
		expect(mmkv).toContain('*configuration->id : "mmkv.default"')

		const kotlin = read('android/app/src/main/java/com/jellify/LegacyStorage.kt')
		expect(kotlin).toContain('const val DEFAULT_STORAGE_ID = "mmkv.default"')
		expect(kotlin).toContain('MessageDigest.getInstance("SHA-256")')
		expect(kotlin).toContain(
			'"nitro-ui-storage-" + digest.joinToString("") { "%02x".format(it) }',
		)
		expect(kotlin).toContain('File(context.filesDir, "mmkv")')

		const swift = read('ios/NitroUI/LegacyStorage.swift')
		expect(swift).toContain('static let defaultStorageId = "mmkv.default"')
		expect(swift).toContain('SHA256.hash(data: Data(id.utf8))')
		expect(swift).toContain(
			'"nitro-ui-storage-" + digest.map { String(format: "%02x", $0) }.joined()',
		)
		expect(swift).toContain('.documentDirectory')
	})

	it('runs before anything opens MMKV', () => {
		const application = read('android/app/src/main/java/com/jellify/MainApplication.kt')
		const migrate = application.indexOf('LegacyStorage.migrate(this)')
		expect(migrate).toBeGreaterThan(-1)
		expect(migrate).toBeLessThan(application.indexOf('StorageModule.initialize(this)'))
		expect(migrate).toBeLessThan(application.indexOf('startCrashReporting()\n'))

		const delegate = read('ios/NitroUI/AppDelegate.swift')
		const start = delegate.indexOf('didFinishLaunchingWithOptions')
		expect(delegate.indexOf('LegacyStorage.migrate()', start)).toBeLessThan(
			delegate.indexOf('nitroUIRegisterAppModules()', start),
		)
	})
})
