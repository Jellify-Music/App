const port = Number(process.env.PORT ?? 9879)

type Original = { serial: string; namespace: string; key: string; value: string }

const originals = new Map<string, Original>()

async function adb(...args: string[]) {
	const child = Bun.spawn(['adb', ...args], { stdout: 'pipe', stderr: 'pipe' })
	const output = await new Response(child.stdout).text()
	if ((await child.exited) !== 0) throw new Error(`adb ${args.join(' ')} failed`)
	return output.trim()
}

function adbSync(...args: string[]) {
	Bun.spawnSync(['adb', ...args], { stdout: 'ignore', stderr: 'ignore' })
}

async function testedDevice() {
	const serials = (await adb('devices'))
		.split('\n')
		.slice(1)
		.map((line) => line.split('\t'))
		.filter(([, state]) => state === 'device')
		.map(([serial]) => serial)
	const forwarding: string[] = []
	for (const serial of serials) {
		if ((await adb('-s', serial, 'reverse', '--list')).includes(`tcp:${port}`)) {
			forwarding.push(serial)
		}
	}
	if (forwarding.length !== 1) {
		throw new Error(`Expected one device forwarding tcp:${port}, found ${forwarding.length}`)
	}
	return forwarding[0]
}

async function putSetting(serial: string, namespace: string, key: string, value: string) {
	const id = `${serial}/${namespace}/${key}`
	if (!originals.has(id)) {
		const original = await adb('-s', serial, 'shell', 'settings', 'get', namespace, key)
		originals.set(id, { serial, namespace, key, value: original })
	}
	await adb('-s', serial, 'shell', 'settings', 'put', namespace, key, value)
}

async function restoreSetting(id: string) {
	const original = originals.get(id)
	if (original === undefined) return
	originals.delete(id)
	const { serial, namespace, key, value } = original
	if (value !== 'null') {
		await adb('-s', serial, 'shell', 'settings', 'put', namespace, key, value)
		return
	}
	await adb('-s', serial, 'shell', 'settings', 'put', namespace, key, '1')
	await Bun.sleep(1000)
	await adb('-s', serial, 'shell', 'settings', 'delete', namespace, key)
}

async function restoreAll() {
	for (const id of [...originals.keys()]) await restoreSetting(id)
}

function restoreAllSync() {
	for (const { serial, namespace, key, value } of originals.values()) {
		if (value !== 'null') {
			adbSync('-s', serial, 'shell', 'settings', 'put', namespace, key, value)
			continue
		}
		adbSync('-s', serial, 'shell', 'settings', 'put', namespace, key, '1')
		Bun.sleepSync(1000)
		adbSync('-s', serial, 'shell', 'settings', 'delete', namespace, key)
	}
	originals.clear()
}

async function deviceTime(serial: string) {
	const [seconds, fraction = '0'] = (await adb('-s', serial, 'shell', 'date', '+%s.%N')).split(
		'.',
	)
	return `${seconds}.${fraction.padEnd(3, '0').slice(0, 3)}`
}

async function resumedPackage(serial: string) {
	const activities = await adb('-s', serial, 'shell', 'dumpsys', 'activity', 'activities')
	const resumed = activities.match(/topResumedActivity=ActivityRecord\{\S+ \S+ ([^/\s]+)\//)
	if (resumed === null) throw new Error('No resumed Activity')
	return resumed[1]
}

async function waitForResume(serial: string, app: string, since: string) {
	const deadline = Date.now() + 15000
	for (;;) {
		const events = await adb(
			'-s',
			serial,
			'logcat',
			'-b',
			'events',
			'-d',
			'-T',
			since,
			'-s',
			'wm_on_resume_called',
		)
		if (events.split('\n').some((line) => line.includes(`,${app}.`))) return
		if (Date.now() > deadline) throw new Error('The Activity did not resume')
		await Bun.sleep(100)
	}
}

async function recreate() {
	const serial = await testedDevice()
	const app = await resumedPackage(serial)
	const current = Number(
		await adb('-s', serial, 'shell', 'settings', 'get', 'system', 'font_scale'),
	)
	const scale = Number.isFinite(current) && current > 0 ? current : 1
	const changed = (scale >= 1.3 ? scale - 0.15 : scale + 0.15).toFixed(2)
	try {
		const since = await deviceTime(serial)
		await putSetting(serial, 'system', 'font_scale', changed)
		await waitForResume(serial, app, since)
	} finally {
		const since = await deviceTime(serial)
		await restoreSetting(`${serial}/system/font_scale`)
		await waitForResume(serial, app, since)
	}
}

process.on('SIGTERM', () => process.exit(0))
process.on('SIGINT', () => process.exit(0))
process.on('exit', restoreAllSync)

Bun.serve({
	port,
	hostname: '127.0.0.1',
	async fetch(request) {
		const { pathname } = new URL(request.url)
		try {
			if (pathname === '/recreate') {
				await recreate()
				return new Response('ok')
			}
			if (pathname === '/restore') {
				await restoreAll()
				return new Response('ok')
			}
			if (pathname.startsWith('/animator-scale/')) {
				const value = pathname.slice('/animator-scale/'.length)
				if (!/^\d+(\.\d+)?$/.test(value)) return new Response('bad scale', { status: 400 })
				await putSetting(await testedDevice(), 'global', 'animator_duration_scale', value)
				await Bun.sleep(500)
				return new Response('ok')
			}
		} catch (error) {
			return new Response(String(error), { status: 500 })
		}
		return new Response('missing', { status: 404 })
	},
})
