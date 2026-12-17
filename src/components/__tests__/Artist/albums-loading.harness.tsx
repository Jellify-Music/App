import { createRef } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { SPINNER_DIAMETER } from 'app-spinner'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import '../../../i18n'
import { createdSpinners } from '../../../__tests__/support/spinners'
import Artist from '../../Artist'
import { JellifyDarkTheme } from '../../theme'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { ArtistProvider } from '../../../providers/Artist'
import { stackScreenLayout } from '../../../screens/screen-layout'
import useJellifyStore from '../../../stores/auth'
import { ThemeProvider } from '../../../theme/ThemeProvider'

const SERVER = 'https://jellyfin.example'

const artist = { Id: 'artist', Name: 'Artist', Type: BaseItemKind.MusicArtist }

const ArtistStack = createStackNavigator()

function ArtistScreen() {
	return (
		<ArtistProvider artist={artist}>
			<Artist />
		</ArtistProvider>
	)
}

function Stack() {
	return (
		<ArtistStack.Navigator screenLayout={stackScreenLayout}>
			<ArtistStack.Screen name='Artist' component={ArtistScreen} />
		</ArtistStack.Navigator>
	)
}

type Frame = { x: number; y: number; width: number; height: number }

const contains = (outer: Frame, inner: Frame) =>
	inner.y >= outer.y - 0.5 && inner.y + inner.height <= outer.y + outer.height + 0.5

const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
})

describe('Artist while its albums load', () => {
	it('shows the spinner centred in a row as tall as the spinner', async () => {
		AXIOS_INSTANCE.defaults.adapter = () => new Promise(() => {})
		useJellifyStore.setState({
			server: { url: SERVER, address: 'jellyfin.example' },
			user: { id: 'user', name: 'demo', accessToken: 'token' },
		})
		const box = createRef<ViewRef>()
		await render(
			<ThemeProvider>
				<QueryClientProvider client={new QueryClient()}>
					<View ref={box} layout={{ width: 360, height: 640 }}>
						<NavigationContainer theme={JellifyDarkTheme}>
							<Stack />
						</NavigationContainer>
					</View>
				</QueryClientProvider>
			</ThemeProvider>,
		)

		await waitFor(() => {
			const spinner = createdSpinners().at(-1)
			expect(spinner).toBeTruthy()
			const frame = spinner!.getFrameInWindow()
			expect(frame.height).toBeCloseTo(SPINNER_DIAMETER.small, 0)
			const wrapper = (spinner!.parent as ViewRef).getFrameInWindow()
			expect(wrapper.height).toBeCloseTo(SPINNER_DIAMETER.small, 0)
			expect(frame.x + frame.width / 2).toBeCloseTo(wrapper.x + wrapper.width / 2, 0)
			for (
				let node = spinner!.parent as ViewRef | undefined;
				node && node !== box.current;
				node = node.parent as ViewRef | undefined
			)
				expect(contains(node.getFrameInWindow(), frame)).toBe(true)
		})
	})
})
