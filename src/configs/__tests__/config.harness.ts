import { describe, expect, it } from 'nitro-ui-harness'
import { version } from '../../../package.json'
import {
	APP_VERSION,
	BUILD_NUMBER,
	GLITCHTIP_DSN,
	IS_FOSS_BUILD,
	IS_MAESTRO_BUILD,
	TELEMETRYDECK_APPID,
} from '../config'
import { Config } from '../env.generated'
import { OTA_UPDATE_ENABLED } from '../ota.config'

describe('build config', () => {
	it('exposes the upstream .env keys as strings', () => {
		expect(Object.keys(Config).sort()).toEqual(
			[
				'GLITCHTIP_DSN',
				'IS_FOSS_BUILD',
				'IS_MAESTRO_BUILD',
				'OTA_UPDATE_ENABLED',
				'TELEMETRYDECK_APPID',
			].sort(),
		)
		for (const value of Object.values(Config)) expect(typeof value).toBe('string')
	})

	it('enables a flag only for the exact string true', () => {
		expect(IS_MAESTRO_BUILD).toBe(Config.IS_MAESTRO_BUILD === 'true')
		expect(IS_FOSS_BUILD).toBe(Config.IS_FOSS_BUILD === 'true')
		expect(OTA_UPDATE_ENABLED).toBe(Config.OTA_UPDATE_ENABLED === 'true')
		expect(GLITCHTIP_DSN).toBe(Config.GLITCHTIP_DSN ?? '')
		expect(TELEMETRYDECK_APPID).toBe(Config.TELEMETRYDECK_APPID ?? '')
	})

	it('has the upstream defaults', () => {
		expect(Config).toEqual({
			OTA_UPDATE_ENABLED: 'true',
			IS_MAESTRO_BUILD: 'false',
			GLITCHTIP_DSN: '',
			TELEMETRYDECK_APPID: '00000000-0000-0000-0000-000000000000',
			IS_FOSS_BUILD: 'false',
		})
	})

	it('reports the package.json version and a build number', () => {
		expect(APP_VERSION).toBe(version)
		expect(Number.isInteger(BUILD_NUMBER)).toBe(true)
		expect(BUILD_NUMBER).toBeGreaterThan(0)
	})
})
