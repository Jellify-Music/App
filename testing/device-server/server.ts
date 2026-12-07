import { Buffer } from 'node:buffer'
import { PNG } from 'pngjs'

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

async function connectedApp(serial: string) {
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

async function testedApp() {
	const serials = (await adb('devices'))
		.split('\n')
		.slice(1)
		.map((line) => line.split('\t'))
		.filter(([, state]) => state === 'device')
		.map(([serial]) => serial)
	const requesting: { serial: string; app: string }[] = []
	for (const serial of serials) {
		if (!(await adb('-s', serial, 'reverse', '--list')).includes(`tcp:${port}`)) continue
		const app = await connectedApp(serial)
		if (app !== null) requesting.push({ serial, app })
	}
	if (requesting.length !== 1) {
		throw new Error(`Expected one app connected to tcp:${port}, found ${requesting.length}`)
	}
	return requesting[0]
}

async function foregroundActivity(serial: string, app: string) {
	const component = await resumedActivity(serial)
	if (!component.startsWith(`${app}/`)) throw new Error(`${app} is not in the foreground`)
	return component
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

async function resumedActivity(serial: string) {
	const activities = await adb('-s', serial, 'shell', 'dumpsys', 'activity', 'activities')
	const resumed = activities.match(/topResumedActivity=ActivityRecord\{\S+ \S+ (\S+\/\S+)/)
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
	const { serial, app } = await testedApp()
	await foregroundActivity(serial, app)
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

const backgrounded = new Map<string, string>()

async function background() {
	const { serial, app } = await testedApp()
	const component = await foregroundActivity(serial, app)
	await adb('-s', serial, 'shell', 'input', 'keyevent', 'KEYCODE_HOME')
	const deadline = Date.now() + 15000
	while ((await resumedActivity(serial)) === component) {
		if (Date.now() > deadline) throw new Error('The Activity did not leave the foreground')
		await Bun.sleep(100)
	}
	backgrounded.set(serial, component)
}

async function foreground() {
	const { serial, app } = await testedApp()
	const component = backgrounded.get(serial)
	if (component === undefined || !component.startsWith(`${app}/`)) {
		throw new Error(`${app} was not sent to the background`)
	}
	const since = await deviceTime(serial)
	await adb('-s', serial, 'shell', 'am', 'start', '-n', component)
	await waitForResume(serial, app, since)
	backgrounded.delete(serial)
}

async function screenColumn(x: number, top: number, bottom: number) {
	const { serial, app } = await testedApp()
	await foregroundActivity(serial, app)
	const child = Bun.spawn(['adb', '-s', serial, 'exec-out', 'screencap', '-p'], {
		stdout: 'pipe',
		stderr: 'ignore',
	})
	const png = Buffer.from(await new Response(child.stdout).arrayBuffer())
	if ((await child.exited) !== 0) throw new Error('adb screencap failed')
	const screen = PNG.sync.read(png)
	if (x >= screen.width || bottom >= screen.height) throw new Error('Outside the screen')
	const column: string[] = []
	for (let y = top; y <= bottom; y++) {
		const offset = (y * screen.width + x) * 4
		const rgb = screen.data.subarray(offset, offset + 3)
		column.push(`#${Buffer.from(rgb).toString('hex')}`)
	}
	return column
}

process.on('SIGTERM', () => process.exit(0))
process.on('SIGINT', () => process.exit(0))
process.on('exit', restoreAllSync)

function reply(body: string, status = 200) {
	return new Response(body, { status, headers: { Connection: 'close' } })
}

Bun.serve({
	port,
	hostname: '127.0.0.1',
	idleTimeout: 60,
	async fetch(request) {
		const { pathname } = new URL(request.url)
		try {
			if (pathname === '/recreate') {
				await recreate()
				return reply('ok')
			}
			if (pathname === '/background') {
				await background()
				return reply('ok')
			}
			if (pathname === '/foreground') {
				await foreground()
				return reply('ok')
			}
			if (pathname === '/restore') {
				await restoreAll()
				return reply('ok')
			}
			if (pathname.startsWith('/animator-scale/')) {
				const value = pathname.slice('/animator-scale/'.length)
				if (!/^\d+(\.\d+)?$/.test(value)) return reply('bad scale', 400)
				await putSetting(
					(await testedApp()).serial,
					'global',
					'animator_duration_scale',
					value,
				)
				await Bun.sleep(500)
				return reply('ok')
			}
			const column = pathname.match(/^\/screen-column\/(\d+)\/(\d+)\/(\d+)$/)
			if (column !== null) {
				const [x, top, bottom] = column.slice(1).map(Number) as [number, number, number]
				if (top > bottom) return reply('bad rows', 400)
				return reply(JSON.stringify(await screenColumn(x, top, bottom)))
			}
		} catch (error) {
			return reply(String(error), 500)
		}
		return reply('missing', 404)
	},
})
