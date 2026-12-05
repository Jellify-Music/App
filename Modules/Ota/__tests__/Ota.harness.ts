import { afterAll, beforeEach, describe, expect, fn, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import {
	OTAUpdateManager,
	checkForOTAUpdates,
	confirmBundle,
	downloadZipFromUrl,
	getAppVersion,
	getBlacklistedVersions,
	getRollbackHistory,
	getStoredOtaVersion,
	getStoredUnzippedPath,
	isPatchSupported,
	markCurrentBundleAsBad,
	rollbackToPreviousBundle,
} from 'app-ota'

const server = 'http://127.0.0.1:8091'
const bundleName = Platform.select({ ios: 'main.hbc', android: 'main.js' })

async function reset() {
	for (let i = 0; i < 5 && getStoredUnzippedPath() !== null; i++) await rollbackToPreviousBundle()
}

let run = ''
const version = (name: string) => `${name}-${run}`

describe('Ota', () => {
	beforeEach(async () => {
		run = await (await fetch(`${server}/run`)).text()
		await reset()
	})
	afterAll(reset)

	it('reports the app version and patch support', () => {
		expect(getAppVersion()).toMatch(/\d/)
		expect(isPatchSupported()).toBe(true)
	})

	it('starts without a stored bundle', () => {
		expect(getStoredOtaVersion()).toBeNull()
		expect(getStoredUnzippedPath()).toBeNull()
	})

	it('downloads a zip, stores the bundle path and the manifest version', async () => {
		const folder = await downloadZipFromUrl(`${server}/v1.zip`)
		expect(folder).toMatch(/ota_unzipped_\d+\/repo-main$/)
		expect(getStoredUnzippedPath()).toBe(`${folder}/${bundleName}`)
		expect(getStoredOtaVersion()).toBe(version('v1'))
	})

	it('reports progress ending with received equal to total', async () => {
		const onProgress = fn()
		await downloadZipFromUrl(`${server}/v1.zip`, onProgress)
		const calls = onProgress.mock.calls
		const last = calls[calls.length - 1]
		expect(last?.[0]).toBe(last?.[1])
		expect(last?.[0]).toBeGreaterThan(0)
	})

	it('finds the bundle in a zip without a top-level folder', async () => {
		await downloadZipFromUrl(`${server}/flat.zip`)
		expect(getStoredUnzippedPath()).toMatch(new RegExp(`ota_unzipped_\\d+/${bundleName}$`))
		expect(getStoredOtaVersion()).toBe(version('flat'))
	})

	it('checks for updates against the stored version', async () => {
		expect(await checkForOTAUpdates(`${server}/ota.version.json`)).toBe(true)
		expect(await checkForOTAUpdates(`${server}/ota.version`)).toBe(true)
		await downloadZipFromUrl(`${server}/v2.zip`)
		expect(await checkForOTAUpdates(`${server}/ota.version.json`)).toBe(false)
		expect(await checkForOTAUpdates(`${server}/ota.version`)).toBe(false)
	})

	it('rolls back to the previous bundle and blacklists the bad version', async () => {
		await downloadZipFromUrl(`${server}/v1.zip`)
		const first = getStoredUnzippedPath()
		await downloadZipFromUrl(`${server}/v2.zip`)
		expect(getStoredOtaVersion()).toBe(version('v2'))

		expect(await rollbackToPreviousBundle()).toBe(true)
		expect(getStoredOtaVersion()).toBe(version('v1'))
		expect(getStoredUnzippedPath()).toBe(first)
		expect(await getBlacklistedVersions()).toContain(version('v2'))
		const history = await getRollbackHistory()
		expect(history[history.length - 1]).toEqual(
			expect.objectContaining({
				fromVersion: version('v2'),
				toVersion: version('v1'),
				reason: 'manual',
			}),
		)
		expect(await checkForOTAUpdates(`${server}/ota.version.json`)).toBe(false)
	})

	it('resets to the original bundle when there is nothing to roll back to', async () => {
		await downloadZipFromUrl(`${server}/v3.zip`)
		await rollbackToPreviousBundle()
		expect(getStoredUnzippedPath()).toBeNull()
		expect(getStoredOtaVersion()).toBeFalsy()
		const history = await getRollbackHistory()
		expect(history[history.length - 1]?.toVersion).toBe('original')
	})

	it('marks the current bundle as bad with a custom reason', async () => {
		await downloadZipFromUrl(`${server}/v1.zip`)
		await downloadZipFromUrl(`${server}/v2.zip`)
		await markCurrentBundleAsBad('black screen')
		expect(getStoredOtaVersion()).toBe(version('v1'))
		const history = await getRollbackHistory()
		expect(history[history.length - 1]?.reason).toBe('black screen')
		expect(await getBlacklistedVersions()).toContain(version('v2'))
	})

	it('confirms a bundle without changing the stored bundle', async () => {
		await downloadZipFromUrl(`${server}/v1.zip`)
		const path = getStoredUnzippedPath()
		confirmBundle()
		expect(getStoredUnzippedPath()).toBe(path)
		expect(getStoredOtaVersion()).toBe(version('v1'))
	})

	it('applies a differential patch to the installed bundle', async () => {
		await downloadZipFromUrl(`${server}/v1.zip`)
		const manager = new OTAUpdateManager(`${server}/v2.zip`, `${server}/ota.version.json`)
		expect(await manager.hasCompatibleUpdate()).toBe(true)
		await manager.downloadUpdate()
		expect(manager.lastDownload?.patch).toBe(true)
		expect(manager.lastDownload?.url).toBe(`${server}/v2-patch.zip`)
		expect(getStoredOtaVersion()).toBe(version('v2'))
		expect(await manager.hasCompatibleUpdate()).toBe(false)
	})

	it('downloads the full bundle when no patch matches the installed version', async () => {
		const manager = new OTAUpdateManager(`${server}/v2.zip`, `${server}/ota.version.json`)
		await manager.downloadUpdate()
		expect(manager.lastDownload?.patch).toBe(false)
		expect(getStoredOtaVersion()).toBe(version('v2'))
	})

	it('rejects a zip without a bundle and keeps the installed one', async () => {
		await downloadZipFromUrl(`${server}/v1.zip`)
		const path = getStoredUnzippedPath()
		await expect(downloadZipFromUrl(`${server}/nobundle.zip`)).rejects.toThrow()
		expect(getStoredUnzippedPath()).toBe(path)
		expect(getStoredOtaVersion()).toBe(version('v1'))
	})

	it('rejects a zip entry that escapes the target directory', async () => {
		await expect(downloadZipFromUrl(`${server}/evil.zip`)).rejects.toThrow()
		expect(getStoredUnzippedPath()).toBeNull()
	})

	it('rejects a failed download', async () => {
		await expect(downloadZipFromUrl(`${server}/missing.zip`)).rejects.toThrow()
		expect(getStoredUnzippedPath()).toBeNull()
	})
})
