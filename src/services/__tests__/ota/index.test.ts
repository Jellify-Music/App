import { beforeEach, expect, mock, test } from 'bun:test'

let compatible: Promise<boolean> = Promise.resolve(true)
let download: Promise<string> = Promise.resolve('path')
let ready = true
let versions: (string | null)[] = []
const alert = mock((..._args: unknown[]) => {})
const navigate = mock((..._args: unknown[]) => {})
const reloadApp = mock(() => {})
const managers: { downloadUrl: string; versionUrl?: string | undefined }[] = []

class OTAUpdateManager {
	lastDownload = null
	constructor(downloadUrl: string, versionUrl?: string) {
		managers.push({ downloadUrl, versionUrl })
	}
	hasCompatibleUpdate() {
		return compatible
	}
	downloadUpdate() {
		return download
	}
	getVersion() {
		return versions.length > 1 ? versions.shift()! : (versions[0] ?? null)
	}
}

mock.module('app-ota', () => ({ OTAUpdateManager, reloadApp }))
mock.module('app-alert', () => ({ Alert: { alert } }))
mock.module('../../../i18n', () => ({ default: { t: (key: string) => key } }))
mock.module('../../../configs/ota.config', () => ({
	OTA_DOWNLOAD_URL: 'download-url',
	OTA_VERSION_URL: 'version-url',
}))
mock.module('../../../screens/navigation', () => ({
	default: { isReady: () => ready, navigate },
}))

const { checkGitVersion, downloadUpdate } = await import('../../ota')

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
	compatible = Promise.resolve(true)
	download = Promise.resolve('path')
	ready = true
	versions = []
	alert.mockClear()
	navigate.mockClear()
	reloadApp.mockClear()
	console.error = () => {}
	console.log = () => {}
})

test('builds the manager from the config URLs', () => {
	expect(managers).toEqual([{ downloadUrl: 'download-url', versionUrl: 'version-url' }])
})

test('downloads when a compatible update exists', async () => {
	checkGitVersion()
	await settle()
	expect(navigate).toHaveBeenCalledWith('Ota')
})

test('does not download without a compatible update', async () => {
	compatible = Promise.resolve(false)
	checkGitVersion()
	await settle()
	expect(navigate).not.toHaveBeenCalled()
	expect(alert).not.toHaveBeenCalled()
})

test('swallows check errors', async () => {
	compatible = Promise.reject(new Error('offline'))
	checkGitVersion()
	await settle()
	expect(navigate).not.toHaveBeenCalled()
})

test('shows the restart alert when the navigator is not ready', async () => {
	ready = false
	downloadUpdate()
	await settle()
	expect(navigate).not.toHaveBeenCalled()
	const [title, message, buttons] = alert.mock.calls[0] as [
		string,
		string,
		{ text: string; style?: string; onPress?: () => void }[],
	]
	expect([title, message]).toEqual(['ota.updated', 'ota.restartInstructions'])
	expect(buttons.map((button) => [button.text, button.style])).toEqual([
		['common.ok', undefined],
		['common.cancel', 'cancel'],
	])
	buttons[0]?.onPress?.()
	expect(reloadApp).toHaveBeenCalledTimes(1)
})

test('alerts on a failed manual download only when asked to', async () => {
	download = Promise.reject(new Error('missing'))
	downloadUpdate()
	await settle()
	expect(alert).not.toHaveBeenCalled()
	downloadUpdate(true)
	await settle()
	expect(alert.mock.calls).toEqual([['ota.notAvailable']])
})

test('does not prompt when the download brings back the installed version', async () => {
	versions = ['ECZ', 'ECZ']
	downloadUpdate()
	await settle()
	expect(navigate).not.toHaveBeenCalled()
	expect(alert).not.toHaveBeenCalled()
})

test('prompts when the download installs a new version', async () => {
	versions = ['TMV', 'ECZ']
	downloadUpdate()
	await settle()
	expect(navigate).toHaveBeenCalledWith('Ota')
})
