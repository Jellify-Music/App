import { useEffect, useState } from 'react'
import { describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { usePerformanceMonitor } from '../use-performance-monitor'

function Churn({ name, threshold, renders }: { name: string; threshold: number; renders: number }) {
	const [count, setCount] = useState(0)
	usePerformanceMonitor(name, threshold)
	useEffect(() => {
		if (count < renders) setCount(count + 1)
	}, [count, renders])
	return null
}

describe('usePerformanceMonitor', () => {
	it('warns once when renders exceed the threshold', async () => {
		const warn = spyOn(console, 'warn')
		await render(<Churn name='Probe' threshold={3} renders={6} />)
		const message = '⚠️ Performance Warning: Probe has rendered 4 times. Consider optimization.'
		await waitFor(() => expect(warn).toHaveBeenCalledWith(message))
		const matching = warn.mock.calls.filter(([text]) =>
			String(text).includes('Performance Warning'),
		)
		expect(matching.length).toBe(1)
	})

	it('stays quiet under the threshold', async () => {
		const warn = spyOn(console, 'warn')
		await render(<Churn name='Quiet' threshold={10} renders={2} />)
		await waitFor(() => expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('Quiet')))
	})

	it('returns the metrics shape', async () => {
		let metrics: ReturnType<typeof usePerformanceMonitor> | undefined
		function Probe() {
			metrics = usePerformanceMonitor('Metrics', 100)
			return null
		}
		await render(<Probe />)
		expect(Object.keys(metrics ?? {}).sort()).toEqual([
			'averageRenderTime',
			'lastRenderTime',
			'renderCount',
			'totalRenderTime',
		])
	})
})
