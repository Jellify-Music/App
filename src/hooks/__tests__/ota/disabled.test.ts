import { expect, mock, test } from 'bun:test'

const confirmBundle = mock(() => {})
const checkGitVersion = mock(() => {})

mock.module('react', () => ({ useEffect: (effect: () => void) => effect() }))
mock.module('app-ota', () => ({ confirmBundle, getStoredOtaVersion: () => null }))
mock.module('../../../services/ota', () => ({ checkGitVersion }))
mock.module('../../../configs/ota.config', () => ({ OTA_UPDATE_ENABLED: false }))

const { useOtaUpdate } = await import('../../ota')

test('does nothing when OTA updates are disabled', () => {
	;(globalThis as { __DEV__?: boolean }).__DEV__ = false
	useOtaUpdate()
	expect(confirmBundle).not.toHaveBeenCalled()
	expect(checkGitVersion).not.toHaveBeenCalled()
})
