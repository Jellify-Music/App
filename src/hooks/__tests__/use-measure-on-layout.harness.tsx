import { cleanup, describe, expect, it, render } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { ResizableWindow, resizeWindow } from '../../__tests__/support/window-resize'
import { useMeasureOnLayout } from '../use-measure-on-layout'

const realSetTimeout = globalThis.setTimeout
const sleep = (ms: number) => new Promise((resolve) => realSetTimeout(resolve, ms))

function Probe({ measure }: { measure: () => number }) {
	useMeasureOnLayout(measure)
	return <View layout={{ flex: 1 }} />
}

async function renderProbe(measure: () => number) {
	await render(
		<ResizableWindow size={{ width: 400, height: 800 }}>
			<Probe measure={measure} />
		</ResizableWindow>,
	)
}

function countTimers() {
	const original = globalThis.setTimeout
	let count = 0
	globalThis.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
		count += 1
		return original(...args)
	}) as typeof setTimeout
	return {
		get count() {
			return count
		},
		restore: () => {
			globalThis.setTimeout = original
		},
	}
}

describe('useMeasureOnLayout', () => {
	it('reads again after mount until two reads agree, then schedules nothing while idle', async () => {
		const measure = countingMeasure(() => 50)
		await renderProbe(measure)
		await sleep(200)
		expect(measure.calls).toBe(2)
		const timers = countTimers()
		await sleep(1000)
		timers.restore()
		expect(measure.calls).toBe(2)
		expect(timers.count).toBe(0)
	})

	it('keeps reading while the frame is still changing, and stops once it has settled', async () => {
		const frames = [0, 0, 10, 30, 40, 40]
		let reads = 0
		await renderProbe(() => frames[Math.min(reads++, frames.length - 1)]!)
		await sleep(300)
		expect(reads).toBe(6)
	})

	it('measures once the layout of a window resize is applied, then goes idle again', async () => {
		const measure = countingMeasure(() => 50)
		await renderProbe(measure)
		await sleep(200)
		const before = measure.calls
		resizeWindow({ width: 860, height: 480 })
		await sleep(200)
		expect(measure.calls).toBe(before + 2)
		await sleep(500)
		expect(measure.calls).toBe(before + 2)
	})

	it('does no work for a size change after it unmounted', async () => {
		const measure = countingMeasure(() => 50)
		await renderProbe(measure)
		resizeWindow({ width: 860, height: 480 })
		await cleanup()
		const calls = measure.calls
		resizeWindow({ width: 400, height: 800 })
		await sleep(300)
		expect(measure.calls).toBe(calls)
	})
})

function countingMeasure(implementation: () => number) {
	const fn = Object.assign(
		() => {
			fn.calls += 1
			return implementation()
		},
		{ calls: 0 },
	)
	return fn
}
