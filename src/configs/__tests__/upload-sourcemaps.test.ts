import { expect, test } from 'bun:test'
import { missingCredentials, uploadCommand } from '../../../scripts/upload-sourcemaps'
import { readBuildConfig } from '../../../scripts/generate-config'
import { RELEASE_NAMES, BUILD_NUMBERS } from '../env.generated'

test('uploads the map with the release and dist the app reports', () => {
	const config = readBuildConfig()
	for (const platform of ['android', 'ios'] as const) {
		const command = uploadCommand(platform, '/stage', config)
		expect(command.slice(0, 3)).toEqual([
			'node_modules/.bin/sentry-cli',
			'sourcemaps',
			'upload',
		])
		expect(command[command.indexOf('--release') + 1]).toBe(RELEASE_NAMES[platform])
		expect(command[command.indexOf('--dist') + 1]).toBe(String(BUILD_NUMBERS[platform]))
		expect(command.slice(-2)).toEqual(['/stage/main.hbc', '/stage/main.hbc.map'])
	}
})

test('reports which credentials are missing', () => {
	expect(missingCredentials({})).toEqual([
		'SENTRY_AUTH_TOKEN',
		'SENTRY_URL',
		'SENTRY_ORG',
		'SENTRY_PROJECT',
	])
	expect(
		missingCredentials({
			SENTRY_AUTH_TOKEN: 'a',
			SENTRY_URL: 'b',
			SENTRY_ORG: 'c',
			SENTRY_PROJECT: 'd',
		}),
	).toEqual([])
})
