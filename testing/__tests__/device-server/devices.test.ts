import { describe, expect, it } from 'bun:test'
import { testedApp, type Adb } from '../../device-server/devices'

const PORT = 9879

type Device = { serial: string; harness: number; uid: string; app: string; connected: boolean }

function hex(port: number) {
	return port.toString(16).toUpperCase().padStart(4, '0')
}

function fakeAdb(devices: Device[]): Adb {
	return async (...args) => {
		if (args[0] === 'devices') {
			return [
				'List of devices attached',
				...devices.map(({ serial }) => `${serial}\tdevice`),
			].join('\n')
		}
		const device = devices.find(({ serial }) => serial === args[1])!
		const command = args.slice(2).join(' ')
		if (command === 'reverse --list') {
			return [PORT, device.harness]
				.map((port) => `host-19 tcp:${port} tcp:${port}`)
				.join('\n')
		}
		if (command === 'shell cat /proc/net/tcp /proc/net/tcp6') {
			const header =
				'  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid'
			if (!device.connected) return header
			return `${header}\n   0: 0100007F:A2C4 0100007F:${hex(PORT)} 01 00000000:00000000 00:00000000 00000000 ${device.uid} 0 1 1`
		}
		if (command === `shell cmd package list packages --uid ${device.uid}`) {
			return `package:${device.app} uid:${device.uid}`
		}
		throw new Error(`Unexpected adb ${args.join(' ')}`)
	}
}

const first: Device = {
	serial: '127.0.0.1:15011',
	harness: 53122,
	uid: '10190',
	app: 'com.cosmonautical.jellify.nitro',
	connected: true,
}
const second: Device = { ...first, serial: '127.0.0.1:15021', harness: 61044, uid: '10191' }

describe('testedApp', () => {
	it('finds the one app connected when the request names no harness port', async () => {
		expect(await testedApp(fakeAdb([first, { ...second, connected: false }]), PORT)).toEqual({
			serial: first.serial,
			app: first.app,
		})
	})

	it('finds the device of the harness port while apps on two devices are connected', async () => {
		const adb = fakeAdb([first, second])
		expect(await testedApp(adb, PORT, second.harness)).toEqual({
			serial: second.serial,
			app: second.app,
		})
		expect(await testedApp(adb, PORT, first.harness)).toEqual({
			serial: first.serial,
			app: first.app,
		})
	})

	it('rejects a request that names no harness port while apps on two devices are connected', async () => {
		await expect(testedApp(fakeAdb([first, second]), PORT)).rejects.toThrow(
			'Expected one app connected to tcp:9879, found 2',
		)
	})

	it('rejects a harness port that no device forwards', async () => {
		await expect(testedApp(fakeAdb([first, second]), PORT, 50000)).rejects.toThrow(
			'Expected one app connected to tcp:9879 from harness port 50000, found 0',
		)
	})
})
