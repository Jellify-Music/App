export type Adb = (...args: string[]) => Promise<string>

export type TestedApp = { serial: string; app: string }

async function connectedApp(adb: Adb, serial: string, port: number) {
	const sockets = await adb('-s', serial, 'shell', 'cat', '/proc/net/tcp', '/proc/net/tcp6')
	const uids = new Set<string>()
	for (const line of sockets.split('\n')) {
		const [, , remote, state, , , , uid] = line.trim().split(/\s+/)
		if (state === '01' && Number.parseInt(remote?.split(':')[1] ?? '', 16) === port)
			uids.add(uid)
	}
	if (uids.size !== 1) return null
	const [uid] = uids
	const packages = (
		await adb('-s', serial, 'shell', 'cmd', 'package', 'list', 'packages', '--uid', uid)
	)
		.split('\n')
		.flatMap((line) => line.match(/^package:(\S+)/)?.[1] ?? [])
	return packages.length === 1 ? packages[0] : null
}

async function reversedPorts(adb: Adb, serial: string) {
	return (await adb('-s', serial, 'reverse', '--list'))
		.split('\n')
		.map((line) => line.trim().split(/\s+/)[1])
}

/**
 * The app that is calling the device server on `port`. With `harness`, only the device whose
 * app loads its tests from that harness port can match, so concurrent runs on other devices
 * don't make the request ambiguous.
 */
export async function testedApp(adb: Adb, port: number, harness?: number): Promise<TestedApp> {
	const serials = (await adb('devices'))
		.split('\n')
		.slice(1)
		.map((line) => line.split('\t'))
		.filter(([, state]) => state === 'device')
		.map(([serial]) => serial)
	const requesting: TestedApp[] = []
	for (const serial of serials) {
		const reversed = await reversedPorts(adb, serial)
		if (!reversed.includes(`tcp:${port}`)) continue
		if (harness !== undefined && !reversed.includes(`tcp:${harness}`)) continue
		const app = await connectedApp(adb, serial, port)
		if (app !== null) requesting.push({ serial, app })
	}
	if (requesting.length !== 1) {
		const from = harness === undefined ? '' : ` from harness port ${harness}`
		throw new Error(
			`Expected one app connected to tcp:${port}${from}, found ${requesting.length}`,
		)
	}
	return requesting[0]
}

export type Run = (...command: string[]) => Promise<string>

/** The simulator whose app is connected to the harness server on `harness`. */
export async function simulatorOf(run: Run, harness: number): Promise<string> {
	const pids = (await run('lsof', '-nP', `-iTCP:${harness}`, '-sTCP:ESTABLISHED', '-Fp'))
		.split('\n')
		.flatMap((line) => line.match(/^p(\d+)$/)?.[1] ?? [])
	const udids = new Set<string>()
	for (const pid of pids) {
		const command = await run('ps', '-o', 'command=', '-p', pid)
		const udid = command.match(/\/CoreSimulator\/Devices\/([0-9A-Fa-f-]{36})\//)?.[1]
		if (udid !== undefined) udids.add(udid)
	}
	if (udids.size !== 1)
		throw new Error(
			`Expected one simulator app connected to harness port ${harness}, found ${udids.size}`,
		)
	return [...udids][0]!
}
