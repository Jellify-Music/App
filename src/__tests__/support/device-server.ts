const DEVICE_SERVER = 'http://127.0.0.1:9879'

type DevBundles = { getServerURL(): string }

declare const NitroModulesProxy: { getHybridClass<T>(name: string): T }

/** The harness host's port, unique to this run, so the device server finds this device. */
const harness = NitroModulesProxy.getHybridClass<DevBundles>('dev.DevBundles')
	.getServerURL()
	.match(/:(\d+)\/?$/)?.[1]

/** Calls an endpoint of `testing/device-server` for the device that runs this test. */
export function deviceServer(path: string, init?: RequestInit) {
	if (harness === undefined) throw new Error('The app was not started by the harness')
	return fetch(`${DEVICE_SERVER}${path}?harness=${harness}`, init)
}
