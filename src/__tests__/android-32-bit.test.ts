import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..', '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

describe('32-bit Android support', () => {
	it('builds armeabi-v7a by default and in CI', () => {
		// The runtime project reads the property too, so a default in app/build.gradle.kts isn't enough
		expect(read('android/gradle.properties')).toContain(
			'nitroUIAbis=arm64-v8a,armeabi-v7a,x86_64',
		)
		expect(read('.github/workflows/build-android.yml')).toContain(
			'for abi in arm64-v8a armeabi-v7a x86_64;',
		)
	})

	it('uses the MMKV build that has 32-bit libraries, in the app and in nitro-mmkv', () => {
		for (const path of [
			'android/app/build.gradle.kts',
			'node_modules/nitro-mmkv/android/build.gradle',
		]) {
			const gradle = read(path)
			expect(gradle).toContain('io.github.zhongwuzw:mmkv:')
			expect(gradle).not.toContain('com.tencent:mmkv')
		}
	})

	it('leaves out libraries for ABIs the app is not built for', () => {
		const gradle = read('android/app/build.gradle.kts')
		expect(gradle).toContain('packaging.jniLibs.excludes +=')
		expect(gradle).toContain('packaging.jniLibs.pickFirsts.clear()')
	})
})
