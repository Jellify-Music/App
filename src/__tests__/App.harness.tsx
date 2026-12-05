import { describe, it, render } from 'nitro-ui-harness'
import { App } from '../App'

describe('App', () => {
	it('renders without crashing', async () => {
		const { unmount } = await render(<App />)
		unmount()
	})
})
