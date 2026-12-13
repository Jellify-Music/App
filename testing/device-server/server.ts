import { Buffer } from 'node:buffer'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { testedApp, type TestedApp } from './devices'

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

async function dismissNotResponding(serial: string) {
	const windows = await adb('-s', serial, 'shell', 'dumpsys', 'window', 'windows')
	if (!windows.includes('Application Not Responding')) return
	const hierarchy = await adb(
		'-s',
		serial,
		'shell',
		'uiautomator dump /sdcard/device-server-ui.xml >/dev/null; cat /sdcard/device-server-ui.xml',
	)
	const wait = hierarchy.match(
		/resource-id="android:id\/aerr_wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/,
	)
	if (wait === null) return
	const [left, top, right, bottom] = wait.slice(1).map(Number) as [number, number, number, number]
	const x = String((left + right) / 2)
	const y = String((top + bottom) / 2)
	await adb('-s', serial, 'shell', 'input', 'tap', x, y)
	await Bun.sleep(500)
}

async function foregroundActivity(serial: string, app: string) {
	await dismissNotResponding(serial)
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

async function restoreAll(serial?: string) {
	for (const [id, original] of [...originals]) {
		if (serial === undefined || original.serial === serial) await restoreSetting(id)
	}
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

async function recreate({ serial, app }: TestedApp) {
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

async function background({ serial, app }: TestedApp) {
	const component = await foregroundActivity(serial, app)
	await adb('-s', serial, 'shell', 'input', 'keyevent', 'KEYCODE_HOME')
	const deadline = Date.now() + 15000
	while ((await resumedActivity(serial)) === component) {
		if (Date.now() > deadline) throw new Error('The Activity did not leave the foreground')
		await Bun.sleep(100)
	}
	backgrounded.set(serial, component)
}

async function foreground({ serial, app }: TestedApp) {
	const component = backgrounded.get(serial)
	if (component === undefined || !component.startsWith(`${app}/`)) {
		throw new Error(`${app} was not sent to the background`)
	}
	const since = await deviceTime(serial)
	await adb('-s', serial, 'shell', 'am', 'start', '-n', component)
	await waitForResume(serial, app, since)
	backgrounded.delete(serial)
}

type Motion = { action: 'DOWN' | 'MOVE' | 'UP'; x: number; y: number; wait?: number }

const MOTION_ACTIONS = new Set(['DOWN', 'MOVE', 'UP'])
const MOTION_MAX_EVENTS = 200
const MOTION_MAX_WAIT = 5000

function motionScript(events: unknown) {
	if (!Array.isArray(events) || events.length === 0 || events.length > MOTION_MAX_EVENTS)
		return null
	const commands: string[] = []
	for (const event of events as Partial<Motion>[]) {
		const { action, x, y, wait = 0 } = event
		if (!MOTION_ACTIONS.has(String(action))) return null
		if (![x, y, wait].every((value) => Number.isFinite(value) && Number(value) >= 0))
			return null
		if (wait > MOTION_MAX_WAIT) return null
		commands.push(`input motionevent ${action} ${Math.round(x!)} ${Math.round(y!)}`)
		if (wait > 0) commands.push(`sleep ${(wait / 1000).toFixed(3)}`)
	}
	return commands.join('; ')
}

async function motion(target: TestedApp, events: unknown) {
	const script = motionScript(events)
	if (script === null) return false
	await foregroundActivity(target.serial, target.app)
	await adb('-s', target.serial, 'shell', script)
	return true
}

async function screenColumn({ serial, app }: TestedApp, x: number, top: number, bottom: number) {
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

async function simulatorScreenColumn(x: number, top: number, bottom: number) {
	const list = Bun.spawn(['xcrun', 'simctl', 'list', 'devices', 'booted', '-j'], {
		stdout: 'pipe',
		stderr: 'ignore',
	})
	const { devices } = JSON.parse(await new Response(list.stdout).text()) as {
		devices: Record<string, { udid: string }[]>
	}
	const booted = Object.values(devices).flat()
	let png: Buffer
	if (booted.length !== 1)
		throw new Error(`Expected one booted simulator, found ${booted.length}`)
	const folder = await mkdtemp(join(tmpdir(), 'device-server-'))
	const file = join(folder, 'screen.png')
	try {
		const child = Bun.spawn(['xcrun', 'simctl', 'io', booted[0]!.udid, 'screenshot', file], {
			stdout: 'ignore',
			stderr: 'ignore',
		})
		if ((await child.exited) !== 0) throw new Error('simctl screenshot failed')
		png = await readFile(file)
	} finally {
		await rm(folder, { recursive: true, force: true })
	}
	const screen = PNG.sync.read(png)
	if (x >= screen.width || bottom >= screen.height) throw new Error('Outside the screen')
	const column: string[] = []
	for (let y = top; y <= bottom; y++) {
		const offset = (y * screen.width + x) * 4
		column.push(`#${Buffer.from(screen.data.subarray(offset, offset + 3)).toString('hex')}`)
	}
	return column
}

/** Puts a finger down at `from` and moves it to `to` in `steps` moves, leaving it down. */
async function holdDrag(
	{ serial, app }: TestedApp,
	x: number,
	from: number,
	to: number,
	steps: number,
) {
	await foregroundActivity(serial, app)
	const moves = Array.from(
		{ length: steps },
		(_, index) =>
			`input motionevent MOVE ${x} ${Math.round(from + ((to - from) * (index + 1)) / steps)}`,
	)
	await adb('-s', serial, 'shell', [`input motionevent DOWN ${x} ${from}`, ...moves].join('; '))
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
		const { pathname, searchParams } = new URL(request.url)
		const harness = searchParams.get('harness')
		if (harness !== null && !/^\d{1,5}$/.test(harness)) return reply('bad harness port', 400)
		const device = () => testedApp(adb, port, harness === null ? undefined : Number(harness))
		try {
			if (pathname === '/recreate') {
				await recreate(await device())
				return reply('ok')
			}
			if (pathname === '/background') {
				await background(await device())
				return reply('ok')
			}
			if (pathname === '/back') {
				await adb(
					'-s',
					(await device()).serial,
					'shell',
					'input',
					'keyevent',
					'KEYCODE_BACK',
				)
				return reply('ok')
			}
			if (pathname === '/foreground') {
				await foreground(await device())
				return reply('ok')
			}
			if (pathname === '/motion' && request.method === 'POST') {
				const { events } = (await request.json()) as { events?: unknown }
				return (await motion(await device(), events))
					? reply('ok')
					: reply('bad events', 400)
			}
			if (pathname === '/restore') {
				await restoreAll(harness === null ? undefined : (await device()).serial)
				return reply('ok')
			}
			if (pathname.startsWith('/animator-scale/')) {
				const value = pathname.slice('/animator-scale/'.length)
				if (!/^\d+(\.\d+)?$/.test(value)) return reply('bad scale', 400)
				await putSetting(
					(await device()).serial,
					'global',
					'animator_duration_scale',
					value,
				)
				await Bun.sleep(500)
				return reply('ok')
			}
			const drag = pathname.match(/^\/hold-drag\/(\d+)\/(\d+)\/(\d+)\/(\d+)$/)
			if (drag !== null) {
				const [x, from, to, steps] = drag.slice(1).map(Number) as [
					number,
					number,
					number,
					number,
				]
				if (steps < 1) return reply('bad steps', 400)
				await holdDrag(await device(), x, from, to, steps)
				return reply('ok')
			}
			const release = pathname.match(/^\/release\/(\d+)\/(\d+)$/)
			if (release !== null) {
				const [x, y] = release.slice(1) as [string, string]
				const { serial } = await device()
				await adb('-s', serial, 'shell', 'input', 'motionevent', 'UP', x, y)
				return reply('ok')
			}
			const column = pathname.match(/^\/screen-column\/(\d+)\/(\d+)\/(\d+)$/)
			if (column !== null) {
				const [x, top, bottom] = column.slice(1).map(Number) as [number, number, number]
				if (top > bottom) return reply('bad rows', 400)
				return reply(JSON.stringify(await screenColumn(await device(), x, top, bottom)))
			}
			const simulatorColumn = pathname.match(
				/^\/simulator-screen-column\/(\d+)\/(\d+)\/(\d+)$/,
			)
			if (simulatorColumn !== null) {
				const [x, top, bottom] = simulatorColumn.slice(1).map(Number) as [
					number,
					number,
					number,
				]
				if (top > bottom) return reply('bad rows', 400)
				return reply(JSON.stringify(await simulatorScreenColumn(x, top, bottom)))
			}
		} catch (error) {
			return reply(String(error), 500)
		}
		return reply('missing', 404)
	},
})
