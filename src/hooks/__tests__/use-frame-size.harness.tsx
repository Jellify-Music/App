import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { ResizableWindow, resizeWindow } from '../../__tests__/support/window-resize'
import { useFrameSize } from '../use-frame-size'

const sizes: { width: number; height: number }[] = []

function Probe() {
	sizes.push(useFrameSize())
	return <View layout={{ flex: 1 }} />
}

describe('useFrameSize', () => {
	afterEach(async () => {
		sizes.length = 0
		await cleanup()
	})

	it('reports the size from the size events and renders once per change', async () => {
		await render(
			<ResizableWindow size={{ width: 400, height: 800 }}>
				<Probe />
			</ResizableWindow>,
		)
		await waitFor(() => expect(sizes.at(-1)!.width).toBeGreaterThan(0))
		const mounted = sizes.length
		resizeWindow({ width: 800, height: 400 })
		await waitFor(() => expect(sizes.at(-1)).toEqual({ width: 800, height: 400 }))
		const rotated = sizes.length
		resizeWindow({ width: 800, height: 400 })
		await new Promise((resolve) => setTimeout(resolve, 100))
		expect(sizes.length).toBe(rotated)
		expect(rotated).toBeLessThanOrEqual(mounted + 2)
	})
})
