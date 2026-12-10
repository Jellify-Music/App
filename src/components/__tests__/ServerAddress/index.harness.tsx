import { QueryClientProvider } from '@tanstack/react-query'
import { NavigationContext } from '@react-navigation/core'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import ServerAddress from '../../ServerAddress'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { queryClient } from '../../../api/client'
import { recordPresses, stopRecordingPresses, viewOfTestID } from '../../../__tests__/support/press'

async function connectButtonHeight(height: number) {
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
	return viewOfTestID('connect_button')!.getFrame().height
}

afterEach(() => {
	stopRecordingPresses()
})

describe('Server address', () => {
	it('shrinks the logo, not the Connect button, when the keyboard leaves little room', async () => {
		const full = await connectButtonHeight(700)
		expect(await connectButtonHeight(360)).toBeCloseTo(full, 0)
	})
})
