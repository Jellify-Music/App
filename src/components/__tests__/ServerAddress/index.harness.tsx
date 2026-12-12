import { QueryClientProvider } from '@tanstack/react-query'
import { NavigationContext } from '@react-navigation/core'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import ServerAddress from '../../ServerAddress'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { queryClient } from '../../../api/client'
import { recordPresses, stopRecordingPresses, viewOfTestID } from '../../../__tests__/support/press'

async function renderScreen(height: number) {
	recordPresses()
	await render(
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<NavigationContext.Provider value={{ navigate: () => {} } as never}>
					<View layout={{ height }}>
						<ServerAddress />
					</View>
				</NavigationContext.Provider>
			</ThemeProvider>
		</QueryClientProvider>,
	)
	await waitFor(() =>
		expect(viewOfTestID('connect_button')?.getFrame().height).toBeGreaterThan(0),
	)
}

afterEach(() => {
	stopRecordingPresses()
})

describe('Server address', () => {
	it('puts the welcome title right under the 200 point logo on a tall screen', async () => {
		await renderScreen(900)
		const screen = viewOfTestID('server_address_screen')!.getFrame()
		const title = viewOfTestID('server_address_title')!.getFrame()
		expect(title.y - screen.y).toBeGreaterThan(200)
		expect(title.y - screen.y).toBeLessThan(220)
		const button = viewOfTestID('connect_button')!.getFrame()
		expect(button.y + button.height).toBeCloseTo(screen.y + screen.height, 0)
	})
})
