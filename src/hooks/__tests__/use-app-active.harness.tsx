import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import useIsAppActive from '../use-app-active'

describe('useAppActive', () => {
	it('reports true while the app is in front', async () => {
		let active: boolean | undefined
		function Probe() {
			active = useIsAppActive()
			return null
		}
		await render(<Probe />)
		await waitFor(() => expect(active).toBe(true))
	})
})
