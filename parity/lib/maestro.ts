import { existsSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { sleep } from './proc'

export type MaestroResult = 'passed' | 'known-failure' | 'assertion' | 'crash' | 'infra'

export type Outcome = { result: MaestroResult; detail: string; failedStep: string | null }

const PREFLIGHT_AUTH =
	'MediaBrowser Client="Jellify Maestro CI", Device="CI", DeviceId="jellify-maestro-ci", Version="1.0.0"'

export function maestroBin() {
	return (
		process.env.MAESTRO_BIN ??
		Bun.which('maestro') ??
		path.join(homedir(), '.maestro', 'bin', 'maestro')
	)
}

export function missingMaestro(): Outcome | null {
	const bin = maestroBin()
	if (existsSync(bin)) return null
	return infra(`Maestro not found at ${bin}. The app was not tested.`)
}

export function infra(detail: string): Outcome {
	return { result: 'infra', detail, failedStep: null }
}

async function status(url: string, init: RequestInit = {}) {
	try {
		const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) })
		return { code: String(response.status), body: await response.text() }
	} catch {
		return { code: '000', body: '' }
	}
}

/**
 * Checks the demo server is up and the test account signs in with an empty password, so an
 * outage is not reported as an app failure.
 */
export async function preflightServer(
	server: string,
	username: string,
	outDir: string,
	attempts = 3,
	delayMs = 10_000,
): Promise<Outcome | null> {
	console.log(`🩺 Preflight: ${server}`)
	let info = { code: '000', body: '' }
	let auth = { code: '000', body: '' }
	for (let attempt = 1; attempt <= attempts; attempt++) {
		info = await status(`${server}/System/Info/Public`)
		auth = await status(`${server}/Users/AuthenticateByName`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Authorization: PREFLIGHT_AUTH },
			body: JSON.stringify({ Username: username, Pw: '' }),
		})
		console.log(
			`  attempt ${attempt}: System/Info/Public=${info.code} AuthenticateByName=${auth.code}`,
		)
		if (info.code === '200' && auth.code === '200') break
		if (attempt < attempts) await sleep(delayMs)
	}
	writeFileSync(path.join(outDir, 'preflight-info.json'), info.body)
	if (info.code === '200' && auth.code === '200') return null
	return infra(
		`Demo server preflight failed (System/Info/Public=${info.code}, AuthenticateByName=${auth.code}). The app was not tested.`,
	)
}

const FAILED_LINE = /Assertion is false:|\.\.\. FAILED$/i

/** Maestro can exit 0 with failed optional assertions; those lines fail the run as upstream does. */
export function scanOutput(log: string) {
	const lines = log.split(/\r?\n/)
	const failed = lines.find((line) => FAILED_LINE.test(line))
	return { failed: failed !== undefined, failedStep: failed ?? null }
}

export async function runMaestro(options: {
	flow: string
	cwd: string
	device?: string
	adbd?: number
	env: Record<string, string>
	log?: string
}): Promise<{ exit: number; failedStep: string | null }> {
	const command = [maestroBin()]
	if (options.adbd)
		command.push('--host', 'localhost', '--port', String(options.adbd), '--platform', 'android')
	else if (options.device) command.push('--device', options.device)
	command.push('test', '--debug-output', 'debug-output', options.flow)
	for (const [key, value] of Object.entries(options.env)) command.push('--env', `${key}=${value}`)
	console.log(`🎭 Running Maestro flow: ${options.flow}`)
	const child = Bun.spawn(command, {
		cwd: options.cwd,
		env: process.env,
		stdout: 'pipe',
		stderr: 'pipe',
	})
	let log = ''
	const decoder = new TextDecoder()
	const pump = async (stream: ReadableStream<Uint8Array>) => {
		for await (const chunk of stream) {
			const text = decoder.decode(chunk, { stream: true })
			log += text
			process.stdout.write(text)
		}
	}
	await Promise.all([pump(child.stdout), pump(child.stderr)])
	let exit = await child.exited
	writeFileSync(path.join(options.cwd, options.log ?? 'maestro-output.log'), log)
	const scan = scanOutput(log)
	if (scan.failed) {
		console.log('❌ Maestro reported failed assertions in output; marking step as failed.')
		exit = 1
	}
	return { exit, failedStep: scan.failedStep }
}

/** Maestro stops when it cannot find the requested device or loses the connection to it. */
export function deviceNotFound(log: string) {
	return /Device .* was requested, but it is not connected|DeviceUnreachableException/.test(log)
}

/** A crash fails the run even if every assertion passed after a relaunch. */
export function classify(options: {
	exit: number
	failedStep: string | null
	crash: string
	anr: string
}): Outcome {
	const { exit, failedStep, crash, anr } = options
	if (crash) {
		const head = crash.split('\n').slice(0, 40).join('\n')
		return {
			result: 'crash',
			failedStep,
			detail: `The app crashed during the run.\n\nFirst failing Maestro step: \`${failedStep ?? 'none'}\`\n\n\`\`\`\n${head}\n\`\`\``,
		}
	}
	if (anr) {
		return {
			result: 'crash',
			failedStep,
			detail: `The app hit an ANR during the run.\n\n\`\`\`\n${anr}\n\`\`\``,
		}
	}
	if (exit !== 0) {
		return {
			result: 'assertion',
			failedStep,
			detail: `A Maestro step failed with no app crash.\n\n\`\`\`\n${failedStep ?? `maestro exited ${exit}`}\n\`\`\``,
		}
	}
	return {
		result: 'passed',
		failedStep: null,
		detail: 'All Maestro steps passed with no crash or ANR.',
	}
}
