import { expect, test } from 'bun:test'
import fs from 'node:fs'
import { parseEnv, readBuildConfig } from '../../../scripts/generate-config'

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

test('reads the version from package.json', () => {
	const { version, buildNumbers } = readBuildConfig()
	expect(version).toBe('1.4.2')
	expect(buildNumbers).toEqual({ android: 213, ios: 323 })
})
