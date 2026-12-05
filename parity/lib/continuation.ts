import { flowStatuses, markStep, type FlowStatus } from './flows'
import { describeKnown, findKnown, type KnownFailure } from './known'
import type { Outcome } from './maestro'

export type Gap = { area: string; reason: string }

export type Steps = Record<string, string | null>

type State = { outcome: Outcome; flows: Record<string, FlowStatus>; steps: Steps }

const stopped = (status: FlowStatus | undefined) =>
	status === 'failed' || status === 'known-failure'

/** Areas after the last failed flow that the aborted Maestro run never reached. */
export function remainingAreas(flows: Record<string, FlowStatus>) {
	const areas = Object.keys(flows)
	const last = areas.findLastIndex((area) => stopped(flows[area]))
	if (last === -1) return []
	return areas.slice(last + 1).filter((area) => flows[area] === 'skipped')
}

/**
 * Runs the remaining areas on the same install. The one recovery the harness allows after a known
 * failure, the same for both apps: relaunch the app (stopping it, without clearing its state), so
 * it is still signed in and no player or sheet from the failed step is left open.
 */
export function continuationFlow(
	header: string,
	controlUrl: string,
	areas: readonly string[],
	recording: string,
) {
	return [
		header.trimEnd(),
		'- launchApp:',
		'    stopApp: true',
		'- extendedWaitUntil:',
		'    visible:',
		'      id: "home-tab-button"',
		'    timeout: 30000',
		`- startRecording: ${recording}`,
		...areas.flatMap((area) => [
			markStep('', controlUrl, area),
			`- runFlow: flows/${area}/flow.yaml`,
		]),
		markStep('', controlUrl, 'end'),
		'- stopRecording',
		'',
	].join('\n')
}

/** `appId: ...` and `---` from the copied `flow-full.yaml`. */
export function flowHeader(flowFull: string) {
	const end = flowFull.indexOf('\n---')
	return end === -1 ? '' : flowFull.slice(0, end + 4)
}

/**
 * Folds one continuation run into the iteration. A failure that matches a known upstream failure
 * is recorded as such; any other failure fails the iteration, and the first one stays its failed
 * step.
 */
export function mergeContinuation(options: {
	state: State
	remaining: readonly string[]
	run: { exit: number; failedStep: string | null; marks: readonly string[]; log: string }
	known: readonly KnownFailure[]
	platform: string
}): State {
	const { state, remaining, run, known, platform } = options
	const statuses = flowStatuses(remaining, run.marks, run.exit === 0)
	const flows = { ...state.flows, ...statuses }
	if (run.exit === 0) return { outcome: state.outcome, flows, steps: state.steps }
	const failedArea = remaining.find((area) => statuses[area] === 'failed')
	const steps = failedArea ? { ...state.steps, [failedArea]: run.failedStep } : state.steps
	const match = findKnown({
		known,
		platform,
		flows: statuses,
		failedStep: run.failedStep,
		log: run.log,
	})
	if (match) {
		flows[match.flow] = 'known-failure'
		return {
			flows,
			steps,
			outcome: {
				...state.outcome,
				detail: `${state.outcome.detail}\n\nIn a continuation run it also failed where upstream fails: ${describeKnown(match)}.`,
			},
		}
	}
	const step = run.failedStep ?? `maestro exited ${run.exit}`
	const detail = `${state.outcome.detail}\n\nA continuation run failed with no app crash.\n\n\`\`\`\n${step}\n\`\`\``
	const outcome: Outcome =
		state.outcome.result === 'assertion'
			? { ...state.outcome, detail }
			: { result: 'assertion', failedStep: run.failedStep, detail }
	return { outcome, flows, steps }
}

/** The failed step of the area the first run stopped in. */
export function firstRunSteps(flows: Record<string, FlowStatus>, failedStep: string | null): Steps {
	const area = Object.keys(flows).find((a) => stopped(flows[a]))
	return area ? { [area]: failedStep } : {}
}

/** Every area that did not run, with the reason. */
export function coverageGaps(
	flows: Record<string, FlowStatus>,
	outcome: Outcome,
	lastContinuation: { failedStep: string | null } | null,
): Gap[] {
	const areas = Object.keys(flows)
	return areas.flatMap((area, index) => {
		if (flows[area] !== 'skipped') return []
		const stop = areas
			.slice(0, index)
			.reverse()
			.find((a) => stopped(flows[a]))
		let reason: string
		if (!stop)
			reason =
				outcome.result === 'infra'
					? `not run: ${outcome.detail.split('\n')[0]}`
					: 'not reached: Maestro stopped before this flow'
		else if (lastContinuation)
			reason = `not reached: the continuation run after ${stop} stopped before this flow${lastContinuation.failedStep ? ` (${lastContinuation.failedStep.trim()})` : ''}`
		else if (flows[stop] === 'failed') reason = `not reached: ${stop} failed`
		else reason = `not reached: ${stop} hit a known upstream failure and no continuation ran`
		return [{ area, reason }]
	})
}
