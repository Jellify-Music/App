import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import {
	InstantMixButton,
	InstantMixIconButton,
} from '../../../Global/components/instant-mix-button'
import FavoriteButton from '../../../Global/components/favorite-button'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import type { StackNavigation } from '../../../../screens/types'

const navigation = { navigate: () => {}, dispatch: () => {} } as unknown as StackNavigation

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ width: 300, flexDirection: 'row' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!.getFrame()
}

describe('Instant mix buttons', () => {
	it('renders the mix button at the default button height', async () => {
		const frame = await frameOf(<InstantMixButton item={{ Id: 'a' }} navigation={navigation} />)
		expect(frame.height).toBeCloseTo(38, 0)
	})

	it('renders the icon button', async () => {
		const frame = await frameOf(
			<InstantMixIconButton item={{ Id: 'a' }} navigation={navigation} />,
		)
		expect(frame.height).toBeGreaterThan(0)
	})
})

describe('FavoriteButton', () => {
	afterEach(() => {
		useJellifyStore.getState().setUser(undefined)
	})

	it('renders a heart without crashing', async () => {
		useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
		const queryClient = new QueryClient()
		const frame = await frameOf(
			<QueryClientProvider client={queryClient}>
				<FavoriteButton item={{ Id: 'a', UserData: { Key: 'a', IsFavorite: false } }} />
			</QueryClientProvider>,
		)
		expect(frame.height).toBeGreaterThan(0)
	})
})
