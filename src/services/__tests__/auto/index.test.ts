import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { Platform } from '../../../../tests/mocks/nitro-ui-core'

const registerAndroidAutoService = mock(() => () => {})
const registerCarPlayService = mock(() => () => {})
mock.module('../../auto/android-auto', () => ({ registerAndroidAutoService }))
mock.module('../../auto/carplay/stand-in', () => ({ registerCarPlayService }))

const { default: registerAutoService } = await import('../../auto')

describe('registerAutoService', () => {
	beforeEach(() => {
		registerAndroidAutoService.mockClear()
		registerCarPlayService.mockClear()
	})

	it('registers Android Auto on Android', () => {
		Platform.OS = 'android'
		registerAutoService()
		expect(registerAndroidAutoService).toHaveBeenCalledTimes(1)
		expect(registerCarPlayService).not.toHaveBeenCalled()
	})

	it('registers CarPlay on iOS', () => {
		Platform.OS = 'ios'
		registerAutoService()
		expect(registerCarPlayService).toHaveBeenCalledTimes(1)
		expect(registerAndroidAutoService).not.toHaveBeenCalled()
	})
})
