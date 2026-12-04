import { describe, expect, it, render } from 'nitro-ui-harness'
import { ProgressRing, VectorPath } from '../src'
import { ProgressRing as NativeProgressRing } from '../src/ProgressRing.nitro'
import { VectorPath as NativeVectorPath } from '../src/VectorPath.nitro'

const SQUARE = 'M 0 0 L 100 0 L 100 100 L 0 100 Z'

describe('VectorPath', () => {
	it('stores parsed commands and view box on the native view', () => {
		const view = new NativeVectorPath()
		view.commands = [0, 0, 0, 1, 10, 10, 3]
		view.viewBoxWidth = 300
		view.viewBoxHeight = 200
		view.fill = 0xff0000ff
		expect(view.commands).toEqual([0, 0, 0, 1, 10, 10, 3])
		expect(view.viewBoxWidth).toBe(300)
		expect(view.viewBoxHeight).toBe(200)
		expect(view.fill).toBe(0xff0000ff)
	})

	it('mounts, updates and unmounts', async () => {
		const layout = { width: 28, height: 28 }
		const { rerender } = await render(
			<VectorPath d={SQUARE} viewBox={[100, 100]} fill='red' layout={layout} />,
		)
		await rerender(<VectorPath d={SQUARE} viewBox={[100, 100]} fill='blue' layout={layout} />)
		await rerender(<VectorPath d={SQUARE} viewBox={[100, 100]} layout={layout} />)
	})
})

describe('ProgressRing', () => {
	it('stores props on the native view', () => {
		const view = new NativeProgressRing()
		view.progress = 0.5
		view.strokeWidth = 4
		view.color = 0x00ff00ff
		expect(view.progress).toBe(0.5)
		expect(view.strokeWidth).toBe(4)
		expect(view.color).toBe(0x00ff00ff)
	})

	it('mounts and animates through progress changes', async () => {
		const layout = { width: 12, height: 12 }
		const { rerender } = await render(
			<ProgressRing progress={0} strokeWidth={4} color='green' layout={layout} />,
		)
		await rerender(
			<ProgressRing progress={0.4} strokeWidth={4} color='green' layout={layout} />,
		)
		await rerender(<ProgressRing progress={1} strokeWidth={4} color='green' layout={layout} />)
	})
})
