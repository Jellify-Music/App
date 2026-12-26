import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let api: { accessToken: string } | undefined
let calls: unknown[] = []
let notify: () => void = () => {}

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { default: useJellifyStore } = await import('../../../../../stores/auth')

mock.module('../../../../../stores/auth/utils', () => ({
	getApi: () => api,
	getUser: () => useJellifyStore.getState().user,
	getLibrary: () => useJellifyStore.getState().library,
}))
mock.module('@jellyfin/sdk/lib/utils/api', () => ({
	getSessionApi: () => ({
		postFullCapabilities: (params: unknown) => {
			calls.push(params)
			notify()
			return Promise.resolve({ status: 204 })
		},
	}),
}))

const { postFullCapabilities } = await import('../../../../mutations/capabilities/utils')
const { MONOCHROME_ICON_URL } = await import('../../../../../configs/config')

const profile = { Name: 'p' }

beforeEach(() => {
	api = undefined
	calls = []
	notify = () => {}
})

describe('postFullCapabilities', () => {
	it('does nothing without an api', () => {
		postFullCapabilities(profile)

		expect(calls).toEqual([])
	})

	it('does nothing with an empty access token', () => {
		api = { accessToken: '' }
		postFullCapabilities(profile)

		expect(calls).toEqual([])
	})

	it('posts the icon url and device profile', async () => {
		api = { accessToken: 'tok' }
		const arrived = new Promise<void>((resolve, reject) => {
			notify = resolve
			setTimeout(() => reject(new Error('capabilities request never arrived')), 2000)
		})
		postFullCapabilities(profile)
		await arrived

		expect(calls).toEqual([
			{
				clientCapabilitiesDto: {
					IconUrl:
						'https://raw.githubusercontent.com/Jellify-Music/App/refs/heads/main/assets/monochrome-logo.svg',
					DeviceProfile: profile,
				},
			},
		])
	})

	// The server dashboard loads the icon from main, so a missing file shows no icon for every release
	it('reports an icon that exists on the main branch', () => {
		const prefix = 'https://raw.githubusercontent.com/Jellify-Music/App/refs/heads/main/'

		expect(MONOCHROME_ICON_URL.startsWith(prefix)).toBe(true)
		expect(existsSync(join(process.cwd(), MONOCHROME_ICON_URL.slice(prefix.length)))).toBe(true)
	})
})
