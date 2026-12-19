import { describe, expect, it } from 'bun:test'
import { pickRuntime, summarizeCrash } from '../../lib/ios'

const device = (name: string) => ({
	identifier: `type.${name.replace(/\s/g, '-')}`,
	name,
	productFamily: 'iPhone',
})

describe('pickRuntime', () => {
	it('takes the newest iOS runtime and its newest regular iPhone', () => {
		const picked = pickRuntime([
			{
				identifier: 'ios-18',
				platform: 'iOS',
				version: '18.6',
				isAvailable: true,
				supportedDeviceTypes: [device('iPhone 16')],
			},
			{
				identifier: 'ios-26',
				platform: 'iOS',
				version: '26.2',
				isAvailable: true,
				supportedDeviceTypes: [
					device('iPhone 17 Pro Max'),
					device('iPhone Air'),
					device('iPhone 16e'),
					device('iPhone 17 Pro'),
					device('iPhone 17'),
				],
			},
			{
				identifier: 'ios-27',
				platform: 'iOS',
				version: '27.0',
				isAvailable: false,
				supportedDeviceTypes: [],
			},
			{
				identifier: 'watch',
				platform: 'watchOS',
				version: '30.0',
				isAvailable: true,
				supportedDeviceTypes: [],
			},
		])
		expect(picked).toEqual({ runtime: 'ios-26', deviceType: 'type.iPhone-17-Pro' })
	})

	it('returns null without an iOS runtime', () => {
		expect(pickRuntime([])).toBeNull()
	})
})

describe('summarizeCrash', () => {
	it('summarises the triggering thread of an .ips report', () => {
		const header = JSON.stringify({ app_name: 'Jellify' })
		const body = JSON.stringify({
			exception: { type: 'EXC_CRASH', signal: 'SIGABRT' },
			usedImages: [{ name: 'Jellify' }, { name: 'libsystem_kernel.dylib' }],
			threads: [
				{ frames: [{ imageIndex: 0, imageOffset: 1 }] },
				{
					triggered: true,
					frames: [
						{ imageIndex: 1, symbol: '__pthread_kill', imageOffset: 2 },
						{ imageIndex: 0, imageOffset: 255 },
					],
				},
			],
		})
		expect(summarizeCrash(`${header}\n${body}`)).toBe(
			'EXC_CRASH (SIGABRT) \n  libsystem_kernel.dylib  __pthread_kill\n  Jellify  0xff',
		)
	})
})
