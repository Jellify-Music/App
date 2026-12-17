import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { infra, maestroBin, type Outcome } from './maestro'
import { background, exec, sleep } from './proc'

const simctl = (...args: string[]) => exec(['xcrun', 'simctl', ...args])

type Runtime = {
	identifier: string
	platform: string
	version: string
	isAvailable: boolean
	supportedDeviceTypes: { identifier: string; name: string; productFamily: string }[]
}

/** Newest installed iOS runtime, and the newest regular iPhone it supports. */
export function pickRuntime(runtimes: Runtime[]) {
	const ios = runtimes
		.filter((r) => r.platform === 'iOS' && r.isAvailable)
		.sort((a, b) => a.version.localeCompare(b.version, undefined, { numeric: true }))
		.pop()
	if (!ios) return null
	const iphones = ios.supportedDeviceTypes.filter((d) => d.productFamily === 'iPhone')
	const device =
		iphones.find((d) => !/\b(SE|mini|Plus|Max|Air)\b|\d+e\b/.test(d.name)) ?? iphones[0]
	if (!device) return null
	return { runtime: ios.identifier, deviceType: device.identifier }
}

export type Simulator = { udid: string; throwaway: boolean }

/**
 * Uses the given simulator, or creates one for this run (the runners' HOME persists between
 * jobs, so a reused simulator would be dirty).
 */
export async function acquireSimulator(requested?: string): Promise<Simulator | Outcome> {
	if (requested) return { udid: requested, throwaway: false }
	const list = await simctl('list', 'runtimes', '-j', 'available')
	const picked = list.code === 0 ? pickRuntime(JSON.parse(list.stdout).runtimes) : null
	if (!picked)
		return infra(
			'No available iOS simulator runtime on this runner. Install one with `xcodebuild -downloadPlatform iOS`. The app was not tested.',
		)
	const name = `parity-${process.env.GITHUB_RUN_ID ?? 'local'}-${process.env.GITHUB_RUN_ATTEMPT ?? '0'}`
	console.log(`📱 Creating simulator ${name}: ${picked.deviceType} on ${picked.runtime}`)
	const created = await simctl('create', name, picked.deviceType, picked.runtime)
	if (created.code !== 0) return infra('Simulator creation failed. The app was not tested.')
	const udid = created.stdout.trim()
	if ((await simctl('boot', udid)).code !== 0) {
		await simctl('delete', udid)
		return infra('Simulator failed to boot. The app was not tested.')
	}
	if ((await simctl('bootstatus', udid, '-b')).code !== 0) {
		await releaseSimulator({ udid, throwaway: true })
		return infra('Simulator never finished booting. The app was not tested.')
	}
	await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLocale', 'en_US')
	await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLanguages', '-array', 'en-US')
	return { udid, throwaway: true }
}

export async function releaseSimulator(simulator: Simulator) {
	if (!simulator.throwaway) {
		await simctl('status_bar', simulator.udid, 'clear')
		return
	}
	await simctl('shutdown', simulator.udid)
	await simctl('delete', simulator.udid)
}

/** Light appearance and a frozen status bar so screenshots compare. */
export async function setUpDevice(udid: string) {
	await simctl('ui', udid, 'appearance', 'light')
	await simctl(
		'status_bar',
		udid,
		'override',
		'--time',
		'9:41',
		'--batteryState',
		'charged',
		'--batteryLevel',
		'100',
		'--wifiBars',
		'3',
		'--cellularBars',
		'4',
	)
}

export async function bundleInfo(app: string) {
	const read = async (key: string) =>
		(
			await exec([
				'/usr/libexec/PlistBuddy',
				'-c',
				`Print :${key}`,
				path.join(app, 'Info.plist'),
			])
		).stdout.trim()
	return {
		id: await read('CFBundleIdentifier'),
		executable: (await read('CFBundleExecutable')) || 'Jellify',
	}
}

export async function install(udid: string, appId: string, app: string): Promise<Outcome | null> {
	console.log(`📱 Installing ${app}...`)
	await simctl('uninstall', udid, appId)
	if ((await simctl('install', udid, app)).code !== 0)
		return infra('App install failed. The app was not tested.')
	return null
}

export function startLogs(udid: string, executable: string, dir: string) {
	console.log('🚀 Starting simulator log capture...')
	return background(
		[
			'xcrun',
			'simctl',
			'spawn',
			udid,
			'log',
			'stream',
			'--style',
			'compact',
			'--level',
			'debug',
			'--predicate',
			`process == "${executable}"`,
		],
		path.join(dir, 'simulator.log'),
	)
}

export async function launch(udid: string, appId: string) {
	console.log('🚀 Launching app...')
	if ((await simctl('launch', udid, appId)).code !== 0)
		console.log('⚠️ App launch command failed; continuing to let Maestro attempt launch.')
	await sleep(5000)
}

export async function stop(udid: string, appId: string) {
	await simctl('terminate', udid, appId)
}

const CRASH_REPORT_DIR = path.join(homedir(), 'Library', 'Logs', 'DiagnosticReports')

type CrashReport = {
	exception?: { type?: string; signal?: string }
	asi?: unknown
	threads?: {
		triggered?: boolean
		frames?: { imageIndex: number; symbol?: string; imageOffset: number }[]
	}[]
	usedImages?: { name?: string }[]
}

/** `.ips` is a one-line JSON header followed by the JSON report body. */
export function summarizeCrash(ips: string) {
	const report: CrashReport = JSON.parse(ips.slice(ips.indexOf('\n') + 1))
	const ex = report.exception ?? {}
	const lines = [
		`${ex.type ?? '?'} (${ex.signal ?? '?'}) ${report.asi ? JSON.stringify(report.asi) : ''}`,
	]
	const thread = (report.threads ?? []).find((t) => t.triggered)
	for (const frame of (thread?.frames ?? []).slice(0, 25)) {
		const image = report.usedImages?.[frame.imageIndex]?.name ?? '?'
		lines.push(`  ${image}  ${frame.symbol ?? `0x${frame.imageOffset.toString(16)}`}`)
	}
	return lines.join('\n')
}

/** Crash reports for simulator apps land in the host's DiagnosticReports. */
export async function collect(
	udid: string,
	executable: string,
	since: number,
	dir: string,
): Promise<{ crash: string; anr: string }> {
	const hierarchy = await exec([maestroBin(), '--device', udid, 'hierarchy'])
	await Bun.write(
		path.join(dir, 'ui_hierarchy.json'),
		hierarchy.code === 0 ? hierarchy.stdout : '',
	)
	await simctl('io', udid, 'screenshot', path.join(dir, 'final_state.png'))
	const reportsDir = path.join(dir, 'crash-reports')
	mkdirSync(reportsDir, { recursive: true })
	let crash = ''
	const reports = existsSync(CRASH_REPORT_DIR)
		? readdirSync(CRASH_REPORT_DIR).filter(
				(name) =>
					name.startsWith(executable) &&
					name.endsWith('.ips') &&
					statSync(path.join(CRASH_REPORT_DIR, name)).mtimeMs > since,
			)
		: []
	for (const name of reports) {
		const target = path.join(reportsDir, name)
		copyFileSync(path.join(CRASH_REPORT_DIR, name), target)
		try {
			crash += `${summarizeCrash(readFileSync(target, 'utf8'))}\n`
		} catch {
			crash += `(unparseable crash report crash-reports/${name})\n`
		}
	}
	return { crash, anr: '' }
}
