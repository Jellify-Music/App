import { expect, mock, test } from 'bun:test'
import * as githubUtils from '../../../Modules/Ota/src/githubUtils'
import { APP_VERSION } from '../env.generated'

mock.module('app-ota', () => githubUtils)

const { OTA_DOWNLOAD_URL, OTA_GITHUB_URL, OTA_VERSION_URL } = await import('../ota.config')

test('points at the App-Bundles repository', () => {
	expect(OTA_GITHUB_URL).toBe('https://github.com/Jellify-Music/App-Bundles')
})

test('uses the release branch of the app version and platform', () => {
	const branch = `nitro_${APP_VERSION}_ios`
	expect(OTA_DOWNLOAD_URL).toBe(
		`https://github.com/Jellify-Music/App-Bundles/archive/refs/heads/${branch}.zip`,
	)
	expect(OTA_VERSION_URL).toBe(
		`https://raw.githubusercontent.com/Jellify-Music/App-Bundles/${branch}/ota.version.json`,
	)
})
