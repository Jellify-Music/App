import { beforeEach, expect, mock, test } from 'bun:test'
import * as githubUtils from '../../../../Modules/Ota/src/githubUtils'

let download: Promise<string> = Promise.resolve('path')
const alert = mock((..._args: unknown[]) => {})
const navigate = mock((..._args: unknown[]) => {})
const haptic = mock((..._args: unknown[]) => {})
const managers: { downloadUrl: string; versionUrl?: string | undefined }[] = []

class OTAUpdateManager {
	constructor(downloadUrl: string, versionUrl?: string) {
		managers.push({ downloadUrl, versionUrl })
	}
	downloadUpdate() {
		return download
	}
}

mock.module('app-ota', () => ({ ...githubUtils, OTAUpdateManager }))
mock.module('app-alert', () => ({ Alert: { alert } }))
mock.module('../../../i18n', () => ({ default: { t: (key: string) => key } }))
mock.module('../../../utils/haptics', () => ({ applyHapticFeedback: haptic }))
mock.module('../../../screens/navigation', () => ({ default: { navigate } }))

const { downloadPRUpdate } = await import('../../ota/pull-request')

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
	download = Promise.resolve('path')
	managers.length = 0
	alert.mockClear()
	navigate.mockClear()
	haptic.mockClear()
})

test('downloads the pull request branch of the platform', () => {
	downloadPRUpdate(42)
	expect(managers).toEqual([
		{
			downloadUrl:
				'https://github.com/Jellify-Music/App-Bundles/archive/refs/heads/PULL_REQUEST_42_ios.zip',
			versionUrl:
				'https://raw.githubusercontent.com/Jellify-Music/App-Bundles/PULL_REQUEST_42_ios/ota.version.json',
		},
	])
})

test('opens the pull request sheet with a success haptic', async () => {
	downloadPRUpdate(42)
	await settle()
	expect(haptic.mock.calls).toEqual([['success']])
	expect(navigate.mock.calls).toEqual([['Ota', { pullRequest: true }]])
})

test('alerts with a fatal haptic when the build is unavailable', async () => {
	download = Promise.reject(new Error('404'))
	downloadPRUpdate(42)
	await settle()
	expect(haptic.mock.calls).toEqual([['fatal']])
	expect(alert.mock.calls).toEqual([['ota.prNotAvailable']])
	expect(navigate).not.toHaveBeenCalled()
})
