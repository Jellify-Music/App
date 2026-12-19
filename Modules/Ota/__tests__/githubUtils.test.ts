import { describe, expect, it } from 'bun:test'
import { githubOTA } from '../src/githubUtils'

describe('githubOTA', () => {
	it('builds the archive and manifest URLs the upstream app uses', () => {
		expect(
			githubOTA({
				githubUrl: 'https://github.com/Jellify-Music/App-Bundles',
				otaVersionPath: 'ota.version.json',
				ref: 'nitro_1.0.0_ios',
			}),
		).toEqual({
			downloadUrl:
				'https://github.com/Jellify-Music/App-Bundles/archive/refs/heads/nitro_1.0.0_ios.zip',
			versionUrl:
				'https://raw.githubusercontent.com/Jellify-Music/App-Bundles/nitro_1.0.0_ios/ota.version.json',
		})
	})

	it('defaults to the ota.version file on main', () => {
		expect(githubOTA({ githubUrl: 'https://github.com/o/r.git/' })).toEqual({
			downloadUrl: 'https://github.com/o/r/archive/refs/heads/main.zip',
			versionUrl: 'https://raw.githubusercontent.com/o/r/main/ota.version',
		})
	})

	it('rejects non-GitHub URLs', () => {
		expect(() => githubOTA({ githubUrl: 'https://example.com/o/r' })).toThrow()
	})
})
