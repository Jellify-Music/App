import { expect, test } from 'bun:test'
import fs from 'node:fs'
import {
	PBXPROJ_PATH,
	parseEnv,
	readAndroidVersionCode,
	readBuildConfig,
	readIOSBuildNumber,
} from '../../../scripts/generate-config'

test('parses the upstream .env formats', () => {
	const env = parseEnv(
		[
			'OTA_UPDATE_ENABLED=true',
			'IS_MAESTRO_BUILD = false',
			'GLITCHTIP_DSN= ""',
			"QUOTED='a b'",
			'COMMENTED=value # note',
			'export EXPORTED="x\\ty"',
			'# IGNORED=1',
			'',
		].join('\n'),
	)
	expect(env).toEqual({
		OTA_UPDATE_ENABLED: 'true',
		IS_MAESTRO_BUILD: 'false',
		GLITCHTIP_DSN: '',
		QUOTED: 'a b',
		COMMENTED: 'value',
		EXPORTED: 'x\ty',
	})
})

test('.env carries the upstream keys and defaults', () => {
	expect(
		parseEnv(fs.readFileSync(new URL('../../../.env', import.meta.url).pathname, 'utf8')),
	).toEqual({
		OTA_UPDATE_ENABLED: 'true',
		IS_MAESTRO_BUILD: 'false',
		GLITCHTIP_DSN: '',
		TELEMETRYDECK_APPID: '00000000-0000-0000-0000-000000000000',
		IS_FOSS_BUILD: 'false',
	})
})

test('reads the version from package.json and the build numbers from the native projects', () => {
	const { version, buildNumbers } = readBuildConfig()
	const manifest = JSON.parse(
		fs.readFileSync(new URL('../../../package.json', import.meta.url).pathname, 'utf8'),
	)
	expect(version).toBe(manifest.version)
	expect(buildNumbers).toEqual({ android: readAndroidVersionCode(), ios: readIOSBuildNumber() })
	expect(Number.isInteger(buildNumbers.android) && buildNumbers.android > 0).toBe(true)
	expect(Number.isInteger(buildNumbers.ios) && buildNumbers.ios > 0).toBe(true)
})

test('keeps the iOS app and sticker pack on the package.json version', () => {
	const pbxproj = fs.readFileSync(PBXPROJ_PATH, 'utf8')
	const versions = new Set(
		[...pbxproj.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map((m) => m[1]),
	)
	expect([...versions]).toEqual([readBuildConfig().version])
})
