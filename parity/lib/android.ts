import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { infra, type Outcome } from './maestro'
import { background, exec, sleep } from './proc'

const adb = (serial: string, ...args: string[]) => exec(['adb', '-s', serial, ...args])

export async function resolveEmulator(requested?: string) {
	if (requested) return requested
	const { stdout } = await exec(['adb', 'devices'])
	const serials = stdout
		.split('\n')
		.map((line) => line.trim().split(/\s+/))
		.filter(([serial, state]) => state === 'device' && serial!.startsWith('emulator-'))
		.map(([serial]) => serial!)
	if (serials.length !== 1)
		throw new Error(`Pass --device: found ${serials.length} running emulators (${serials})`)
	return serials[0]!
}

/**
 * Maestro only finds emulators through adb on port 5037, so one on another adb server is reached
 * through its own adbd port (console port + 1). A forwarded emulator (`127.0.0.1:<port>`, the cloud
 * emulators) is already its adbd port.
 */
export function adbdPort(serial: string) {
	const consolePort = serial.match(/^emulator-(\d+)$/)?.[1]
	if (consolePort) return Number(consolePort) + 1
	const forwarded = serial.match(/^127\.0\.0\.1:(\d+)$/)?.[1]
	return forwarded ? Number(forwarded) : undefined
}

function demo(serial: string, command: string, ...extras: string[]) {
	return adb(
		serial,
		'shell',
		'am',
		'broadcast',
		'-a',
		'com.android.systemui.demo',
		'-e',
		'command',
		command,
		...extras,
	)
}

/** Light theme, default font size and a frozen status bar so screenshots compare. */
export async function setUpDevice(serial: string) {
	await adb(serial, 'shell', 'settings', 'put', 'system', 'font_scale', '1.0')
	await adb(serial, 'shell', 'cmd', 'uimode', 'night', 'no')
	await adb(serial, 'shell', 'settings', 'put', 'global', 'sysui_demo_allowed', '1')
	await demo(serial, 'enter')
	await demo(serial, 'clock', '-e', 'hhmm', '1200')
	await demo(serial, 'battery', '-e', 'level', '100', '-e', 'plugged', 'false')
	await demo(serial, 'network', '-e', 'wifi', 'show', '-e', 'level', '4')
	await demo(serial, 'notifications', '-e', 'visible', 'false')
}

export async function tearDownDevice(serial: string) {
	await demo(serial, 'exit')
}

export async function install(serial: string, appId: string, apk: string): Promise<Outcome | null> {
	console.log(`📱 Installing ${apk}...`)
	if ((await adb(serial, 'install', '-r', apk)).code !== 0) {
		await adb(serial, 'uninstall', appId)
		if ((await adb(serial, 'install', apk)).code !== 0)
			return infra('APK install failed. The app was not tested.')
	}
	return null
}

export async function startLogs(serial: string, dir: string) {
	console.log('🚀 Starting logcat capture...')
	if ((await adb(serial, 'logcat', '-c', '-b', 'all')).code !== 0)
		await adb(serial, 'logcat', '-c')
	return background(
		[
			'adb',
			'-s',
			serial,
			'logcat',
			'-b',
			'main,system,crash',
			'*:W',
			'ReactNative:V',
			'ReactNativeJS:V',
			'TrackPlayer:V',
		],
		path.join(dir, 'logcat.txt'),
	)
}

export async function launch(serial: string, appId: string) {
	console.log('🚀 Launching app...')
	const resolved = await adb(
		serial,
		'shell',
		'cmd',
		'package',
		'resolve-activity',
		'--brief',
		appId,
	)
	const component = resolved.stdout.trim().split('\n').at(-1)?.trim()
	const started =
		component && component.includes('/')
			? (await adb(serial, 'shell', 'am', 'start', '-W', '-n', component)).code === 0
			: false
	if (!started) {
		const monkey = await adb(
			serial,
			'shell',
			'monkey',
			'-p',
			appId,
			'-c',
			'android.intent.category.LAUNCHER',
			'1',
		)
		if (monkey.code !== 0)
			console.log('⚠️ App launch command failed; continuing to let Maestro attempt launch.')
	}
	await sleep(5000)
}

export async function stop(serial: string, appId: string) {
	await adb(serial, 'shell', 'am', 'force-stop', appId)
}

/**
 * JS fatals rethrown by React Native can log without a "Process:" line, so every FATAL block is
 * kept unless it names some other process.
 */
export function fatalBlocks(crashLog: string, appId: string) {
	const proc = `Process: ${appId}`
	let out = ''
	let block = ''
	let keep = false
	for (const line of crashLog.split('\n')) {
		if (line.includes('FATAL EXCEPTION')) {
			if (keep) out += block
			block = ''
			keep = true
		}
		if (keep) {
			block += `${line}\n`
			if (line.includes('Process: ') && !line.includes(proc)) keep = false
		}
	}
	if (keep) out += block
	return out
}

export function eventLines(events: string, tag: string, appId: string) {
	const pattern = new RegExp(`${tag}.*${appId}`)
	return events
		.split('\n')
		.filter((line) => pattern.test(line))
		.join('\n')
}

/** Dumps the crash and event buffers, which survive app restarts, and the final hierarchy. */
export async function collect(serial: string, appId: string, dir: string) {
	const crashLog = (await adb(serial, 'logcat', '-d', '-b', 'crash')).stdout
	const events = (await adb(serial, 'logcat', '-d', '-b', 'events')).stdout
	writeFileSync(path.join(dir, 'logcat-crash.txt'), crashLog)
	writeFileSync(path.join(dir, 'logcat-events.txt'), events)
	await adb(serial, 'shell', 'uiautomator', 'dump', '/sdcard/ui_hierarchy.xml')
	await adb(serial, 'pull', '/sdcard/ui_hierarchy.xml', path.join(dir, 'ui_hierarchy.xml'))
	const crash = fatalBlocks(crashLog, appId) || eventLines(events, 'am_crash', appId)
	return { crash, anr: eventLines(events, 'am_anr', appId) }
}
