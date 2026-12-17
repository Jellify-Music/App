import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import * as android from './lib/android'
import { compareAreas } from './lib/areas'
import { buildDir, resolveBuild, type Build, type Platform } from './lib/builds'
import { watchScreenshots } from './lib/captures'
import { acceptRequests, acceptScreens, loadExpected } from './lib/expected'
import { portOverrides } from './lib/overrides'
import { flowAreas, flowStatuses, prepareMaestro, type FlowStatus } from './lib/flows'
import * as ios from './lib/ios'
import {
	continuationFlow,
	coverageGaps,
	firstRunSteps,
	flowHeader,
	mergeContinuation,
	remainingAreas,
	type Gap,
	type Steps,
} from './lib/continuation'
import { detectMutations } from './lib/detection'
import { applyKnownFailures, loadKnownFailures, mayPassAreas } from './lib/known'
import {
	classify,
	deviceNotFound,
	infra,
	missingMaestro,
	preflightServer,
	runMaestro,
	type Outcome,
} from './lib/maestro'
import { checkStability } from './lib/stability'
import { readStamps } from './lib/timestamps'
import { MUTATIONS, type MutationName } from './mutations'
import { startProxy } from './proxy'
import { redactTree } from './redact'
import { renderReport, renderSummary, type IterationResult, type ParityResult } from './report'
import { diffRequests, readLog } from './requests-diff'
import { diffScreens, loadMasks } from './screens-diff'
import upstream from './upstream.json'

const root = path.resolve(import.meta.dir, '..')
const here = import.meta.dir

const { values } = parseArgs({
	options: {
		platform: { type: 'string' },
		apps: { type: 'string', default: 'upstream,rewrite' },
		iterations: { type: 'string' },
		flows: { type: 'string' },
		'no-proxy': { type: 'boolean', default: false },
		out: { type: 'string', default: 'parity-out' },
		device: { type: 'string' },
		'adb-port': { type: 'string' },
		'upstream-build': { type: 'string' },
		'rewrite-build': { type: 'string' },
		'proxy-port': { type: 'string', default: '8096' },
		'control-port': { type: 'string', default: '8097' },
		server: { type: 'string' },
		'app-server': { type: 'string' },
		username: { type: 'string' },
		'expect-detected': { type: 'string' },
	},
})

const platform = values.platform as Platform
if (platform !== 'android' && platform !== 'ios') {
	console.error(
		'Usage: bun parity/run.ts --platform android|ios [--apps upstream,rewrite] [--iterations upstream,rewrite,upstream] [--flows setup,home] [--no-proxy] [--out parity-out] [--device <serial|udid>] [--adb-port 5038] [--app-server <url>] [--expect-detected testid,limit,move]',
	)
	process.exit(2)
}

const adbPort = values['adb-port'] ?? process.env.ANDROID_ADB_SERVER_PORT
if (adbPort) process.env.ANDROID_ADB_SERVER_PORT = adbPort

const list = (value: string | undefined) => value?.split(',').filter(Boolean) ?? []
const apps = list(values.apps)
const iterations = list(values.iterations).length > 0 ? list(values.iterations) : apps
for (const app of iterations)
	if (app !== 'upstream' && app !== 'rewrite') throw new Error(`Unknown app: ${app}`)
const expectDetected = list(values['expect-detected']) as MutationName[]
for (const name of expectDetected)
	if (!MUTATIONS.some((m) => m.name === name)) throw new Error(`Unknown mutation: ${name}`)
const only = list(values.flows).length > 0 ? list(values.flows) : undefined
const proxied = !values['no-proxy']
const server = values.server ?? process.env.MAESTRO_SERVER_ADDRESS ?? upstream.server
const username = values.username ?? process.env.MAESTRO_USERNAME ?? upstream.username
const proxyPort = Number(values['proxy-port'])
const controlPort = Number(values['control-port'])
const controlUrl = `http://127.0.0.1:${controlPort}`
const outRoot = path.resolve(values.out!)
const platformDir = path.join(outRoot, platform)
const appServer = values['app-server']
	? values['app-server']
	: proxied
		? `http://${platform === 'android' ? '10.0.2.2' : '127.0.0.1'}:${proxyPort}`
		: server

rmSync(platformDir, { recursive: true, force: true })
mkdirSync(platformDir, { recursive: true })

const builds = new Map<string, Build | null>()
for (const app of new Set([...apps, ...iterations])) {
	const location = values[app === 'upstream' ? 'upstream-build' : 'rewrite-build']
	builds.set(app, await resolveBuild(location ?? buildDir(root, platform, app)))
}

const areas = flowAreas(readFileSync(path.join(root, 'maestro', 'flow-full.yaml'), 'utf8')).filter(
	(area) => !only || only.includes(area),
)

const control = (route: string, body: unknown) =>
	fetch(`${controlUrl}/__parity/${route}`, {
		method: 'POST',
		body: typeof body === 'string' ? body : JSON.stringify(body),
	})
		.then((r) => r.json() as Promise<{ marks?: string[] }>)
		.catch(() => ({}) as { marks?: string[] })

let proxy: ReturnType<typeof startProxy> | undefined
let blocked: Outcome | null = missingMaestro()
try {
	proxy = startProxy({ target: server, outRoot, port: proxyPort, controlPort, traffic: proxied })
} catch (error) {
	blocked ??= infra(
		`The parity proxy could not listen on ports ${proxyPort}/${controlPort} (${error}). The app was not tested.`,
	)
}
blocked ??= await preflightServer(server, username, platformDir)
let device: string | undefined
let simulator: ios.Simulator | undefined
if (!blocked) {
	if (platform === 'android') {
		try {
			device = await android.resolveEmulator(values.device)
			await android.setUpDevice(device)
		} catch (error) {
			blocked = infra(
				`${error instanceof Error ? error.message : error}. The app was not tested.`,
			)
		}
	} else {
		const acquired = await ios.acquireSimulator(values.device)
		if ('udid' in acquired) {
			simulator = acquired
			device = acquired.udid
			await ios.setUpDevice(device)
		} else blocked = acquired
	}
}

type Judged = {
	outcome: Outcome
	flows: Record<string, FlowStatus>
	steps: Steps
	coverage: Gap[]
}

const knownFailures = loadKnownFailures(path.join(here, 'known-failures.yaml'))
const notRun = (outcome: Outcome): Judged => {
	const flows = flowStatuses(areas, [], false)
	return { outcome, flows, steps: {}, coverage: coverageGaps(flows, outcome, null) }
}
const marksSoFar = () =>
	fetch(`${controlUrl}/__parity/health`)
		.then((r) => r.json() as Promise<{ marks?: string[] }>)
		.then((health) => health.marks ?? [])
		.catch(() => [] as string[])

async function runIteration(iteration: number, app: string, dir: string): Promise<Judged> {
	const build = builds.get(app)
	if (!build) return notRun(infra(`No ${app} build for ${platform}. The app was not tested.`))
	if (blocked) return notRun(blocked)
	const flow = prepareMaestro({
		source: path.join(root, 'maestro'),
		target: path.join(root, 'parity-work', platform, `${iteration}-${app}`, 'maestro'),
		appId: build.id,
		controlUrl,
		only,
		overrides: portOverrides(app, platform),
	})
	const serial = device!
	const installed =
		platform === 'android'
			? await android.install(serial, build.id, build.artifact)
			: await ios.install(serial, build.id, build.artifact)
	if (installed) return notRun(installed)
	const since = Date.now()
	const stopLogs =
		platform === 'android'
			? await android.startLogs(serial, dir)
			: ios.startLogs(serial, build.executable, dir)
	if (platform === 'android') await android.launch(serial, build.id)
	else await ios.launch(serial, build.id)
	const stopWatching = watchScreenshots(dir)
	const env = { server_address: appServer, username }
	const adbd =
		platform === 'android' && adbPort && adbPort !== '5037'
			? android.adbdPort(serial)
			: undefined
	const run = await runMaestro({ flow, cwd: dir, device: serial, adbd, env })
	const firstLog = readFileSync(path.join(dir, 'maestro-output.log'), 'utf8')
	if (deviceNotFound(firstLog)) {
		stopWatching()
		await stopLogs()
		return notRun(
			infra(
				`Maestro could not find or reach ${serial} (it only lists devices of the adb server on port 5037; pass --adb-port for an emulator on another adb server). The app was not tested.`,
			),
		)
	}
	const firstMarks = await marksSoFar()
	const known = applyKnownFailures({
		known: knownFailures,
		platform,
		app,
		outcome: classify({ ...run, crash: '', anr: '' }),
		flows: flowStatuses(areas, firstMarks, run.exit === 0),
		log: firstLog,
	})
	let judged = { ...known, steps: firstRunSteps(known.flows, known.outcome.failedStep) }
	const header = flowHeader(readFileSync(path.join(path.dirname(flow), 'flow-full.yaml'), 'utf8'))
	let lastContinuation: { failedStep: string | null } | null = null
	let markCount = firstMarks.length
	let remaining = judged.outcome.result === 'known-failure' ? remainingAreas(judged.flows) : []
	for (let round = 1; remaining.length > 0; round++) {
		console.log(`↪️  Continuation ${round}: ${remaining.join(', ')}`)
		const continuation = path.join(path.dirname(flow), `parity-flow-continue-${round}.yaml`)
		writeFileSync(
			continuation,
			continuationFlow(header, controlUrl, remaining, `continued_test_suite_${round}`),
		)
		const log = `maestro-output-continued-${round}.log`
		const next = await runMaestro({
			flow: continuation,
			cwd: dir,
			device: serial,
			adbd,
			env,
			log,
		})
		const allMarks = await marksSoFar()
		const marks = allMarks.slice(markCount)
		markCount = allMarks.length
		judged = mergeContinuation({
			state: judged,
			remaining,
			run: { ...next, marks, log: readFileSync(path.join(dir, log), 'utf8') },
			known: knownFailures,
			platform,
		})
		lastContinuation = { failedStep: next.exit === 0 ? null : next.failedStep }
		if (!remaining.some((area) => marks.includes(area))) break
		remaining = remainingAreas(judged.flows)
	}
	console.log(`📸 ${stopWatching()} screenshots captured`)
	await stopLogs()
	const found =
		platform === 'android'
			? await android.collect(serial, build.id, dir)
			: await ios.collect(serial, build.executable, since, dir)
	if (platform === 'android') await android.stop(serial, build.id)
	else await ios.stop(serial, build.id)
	const outcome =
		found.crash || found.anr
			? classify({ exit: 1, failedStep: judged.outcome.failedStep, ...found })
			: judged.outcome
	return {
		outcome,
		flows: judged.flows,
		steps: judged.steps,
		coverage: coverageGaps(judged.flows, outcome, lastContinuation),
	}
}

const results: IterationResult[] = []
const timestamps: ParityResult['timestamps'] = {}
for (const [index, app] of iterations.entries()) {
	const iteration = index + 1
	const dir = path.join(platformDir, `${iteration}-${app}`)
	mkdirSync(dir, { recursive: true })
	console.log(`\n▶️  ${platform} iteration ${iteration}: ${app}`)
	await control('run', { app, iteration, platform })
	const { outcome, flows, steps, coverage } = await runIteration(iteration, app, dir).catch(
		(error) =>
			notRun(infra(`The harness failed: ${error instanceof Error ? error.message : error}`)),
	)
	await control('stop', {})
	redactTree(dir)
	const relative = path.relative(platformDir, dir)
	timestamps[relative] = Object.fromEntries(readStamps(dir, platformDir))
	const videos = [...new Bun.Glob('**/*.mp4').scanSync({ cwd: dir, dot: true })]
		.sort()
		.map((video) => `${relative}/${video}`)
	results.push({
		iteration,
		app,
		appId: builds.get(app)?.id ?? '',
		maestro: outcome.result,
		failedStep: outcome.failedStep,
		detail: outcome.detail,
		flows,
		steps,
		coverage,
		dir: relative,
		videos,
	})
	console.log(`🏁 Result: ${outcome.result}`)
}

if (device && platform === 'android') await android.tearDownDevice(device)
if (simulator) await ios.releaseSimulator(simulator)
await proxy?.stop()

const first = (app: string) => results.find((r) => r.app === app)
const upstreamRun = first('upstream')
const rewriteRun = first('rewrite')
const upstreamAgain = results.filter((r) => r.app === 'upstream')[1]
const expected = loadExpected(path.join(here, 'expected-differences.yaml'))
const toRelative = (file: string | null) => (file ? path.relative(platformDir, file) : null)

const result: ParityResult = {
	platform,
	generatedAt: new Date().toISOString(),
	server,
	proxied,
	iterations: results,
	compared: null,
	areas: null,
	screenshots: [],
	requests: null,
	stability: null,
	timestamps,
}

function compare(upstreamRun: IterationResult, rewriteRun: IterationResult, label = 'rewrite') {
	const captures = (run: IterationResult) => path.join(platformDir, run.dir, 'captures')
	result.compared = {
		upstream: `${upstreamRun.iteration}-upstream`,
		rewrite: `${rewriteRun.iteration}-${label}`,
		...(upstreamAgain ? { upstreamAgain: `${upstreamAgain.iteration}-upstream` } : {}),
	}
	const pairs = diffScreens({
		upstream: captures(upstreamRun),
		rewrite: captures(rewriteRun),
		upstreamAgain: upstreamAgain ? captures(upstreamAgain) : undefined,
		diffDir: path.join(platformDir, 'diffs'),
		masks: loadMasks(path.join(here, 'screenshot-masks.yaml'), platform),
	}).map((pair) => ({
		...pair,
		upstream: toRelative(pair.upstream),
		rewrite: toRelative(pair.rewrite),
		diff: toRelative(pair.diff),
	}))
	result.screenshots = acceptScreens(pairs, expected, platform)
	if (proxied) {
		const log = (run: IterationResult) =>
			readLog(path.join(platformDir, run.dir, 'requests.jsonl'))
		const diff = diffRequests({
			upstream: log(upstreamRun),
			upstreamAgain: upstreamAgain ? log(upstreamAgain) : undefined,
			rewrite: log(rewriteRun),
		})
		result.requests = { ...diff, accepted: acceptRequests(diff, expected) }
		writeFileSync(
			path.join(platformDir, 'requests-diff.json'),
			JSON.stringify(result.requests, null, '\t'),
		)
	}
}

if (upstreamRun && rewriteRun) {
	result.areas = compareAreas(upstreamRun, rewriteRun, mayPassAreas(knownFailures, platform))
	try {
		compare(upstreamRun, rewriteRun)
	} catch (error) {
		result.error = `Comparing the runs failed: ${error instanceof Error ? error.stack : error}`
		console.error(result.error)
	}
}

if (!rewriteRun && upstreamRun && upstreamAgain) {
	try {
		compare(upstreamRun, upstreamAgain, 'upstream')
		result.areas = compareAreas(upstreamRun, upstreamAgain)
		result.stability = checkStability({
			areas: result.areas,
			screenshots: result.screenshots,
			requests: result.requests,
		})
	} catch (error) {
		result.error = `Comparing the runs failed: ${error instanceof Error ? error.stack : error}`
		console.error(result.error)
	}
}

if (expectDetected.length > 0) result.detections = detectMutations(result, expectDetected)

writeFileSync(path.join(platformDir, 'result.json'), JSON.stringify(result, null, '\t'))
writeFileSync(path.join(platformDir, 'report.html'), renderReport(result))
const summary = renderSummary(result)
writeFileSync(path.join(platformDir, 'summary.md'), summary)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
console.log(`\n${summary}\n📄 ${path.join(platformDir, 'report.html')}`)

const judged = results.filter((r) => r.app === 'rewrite')
const broken = (r: IterationResult) => r.maestro === 'crash' || r.maestro === 'infra'
const failing = result.areas
	? judged.some(broken) || result.areas.some((a) => a.verdict === 'differs')
	: (judged.length > 0 ? judged : results).some(
			(r) => r.maestro !== 'passed' && r.maestro !== 'known-failure',
		)
const unstable = result.stability !== null && !result.stability.stable
const undetected = result.detections?.some((d) => !d.detected) ?? false
if (process.env.GITHUB_OUTPUT)
	appendFileSync(
		process.env.GITHUB_OUTPUT,
		`maestro_result=${(judged[0] ?? results[0])?.maestro ?? 'infra'}\n`,
	)
if (expectDetected.length > 0) process.exit(undetected ? 1 : 0)
process.exit(failing || unstable ? 1 : 0)
