import { beforeEach, expect, mock, test } from 'bun:test'

let stored: string | null = null
const confirmBundle = mock(() => {})
const checkGitVersion = mock(() => {})

mock.module('react', () => ({ useEffect: (effect: () => void) => effect() }))
mock.module('app-ota', () => ({ confirmBundle, getStoredOtaVersion: () => stored }))
mock.module('../../../services/ota', () => ({ checkGitVersion }))
mock.module('../../../configs/ota.config', () => ({ OTA_UPDATE_ENABLED: true }))

const { useOtaUpdate } = await import('../../ota')

beforeEach(() => {
	stored = null
	;(globalThis as { __DEV__?: boolean }).__DEV__ = false
	confirmBundle.mockClear()
	checkGitVersion.mockClear()
})

test('does nothing in development', () => {
	;(globalThis as { __DEV__?: boolean }).__DEV__ = true
	useOtaUpdate()
	expect(confirmBundle).not.toHaveBeenCalled()
	expect(checkGitVersion).not.toHaveBeenCalled()
})

test('confirms the bundle and checks for an update', () => {
	stored = 'abc123'
	useOtaUpdate()
	expect(confirmBundle).toHaveBeenCalledTimes(1)
	expect(checkGitVersion).toHaveBeenCalledTimes(1)
})

test('checks for an update without a stored version', () => {
	useOtaUpdate()
	expect(confirmBundle).toHaveBeenCalledTimes(1)
	expect(checkGitVersion).toHaveBeenCalledTimes(1)
})

test('confirms but does not check when a pull request bundle is stored', () => {
	stored = 'PULL_REQUEST_12_ios-abc'
	useOtaUpdate()
	expect(confirmBundle).toHaveBeenCalledTimes(1)
	expect(checkGitVersion).not.toHaveBeenCalled()
})
