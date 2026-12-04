import { useMemo, useState } from 'react'
import { Linking, Platform } from 'nitro-ui-core'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { createBottomTabNavigator, NavigationContainer } from 'nitro-ui-navigation'
import {
	Image,
	TapGestureRecognizer,
	Text,
	useColorScheme,
	useSafeAreaInsets,
	View,
} from 'nitro-ui-renderer'
import exploreIcon from './assets/icons/explore.svg'
import homeIcon from './assets/icons/home.svg'
import logo from './assets/logo.svg'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastHost } from './components/Toast'
import JellifyToastConfig from './configs/styling/toast'
import { ThemeProvider, useTheme } from './theme'

const Tab = createBottomTabNavigator()
// Android and iOS before 26 have no glass, so buttons get a plain background there.
const buttonBackground = isLiquidGlassSupported ? undefined : 'rgba(120, 120, 128, 0.16)'

function HomeScreen() {
	const colorScheme = useColorScheme()
	return (
		<View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
			<Image image={logo} layout={{ width: 176, height: 80, marginBottom: 16 }} />
			<Text fontSize={28} color={colorScheme === 'dark' ? 'white' : 'black'}>
				NitroUI
			</Text>
			<Text color={0x666666ff} layout={{ marginTop: 8 }}>
				Edit src/App.tsx to get started.
			</Text>
		</View>
	)
}

function ExploreScreen() {
	const colorScheme = useColorScheme()
	const openDocs = useMemo(() => {
		const gesture = new TapGestureRecognizer()
		gesture.onTap = () => {
			Linking.openURL('https://nitro-ui.com').catch(console.error)
		}
		return [gesture]
	}, [])
	return (
		<View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
			<Text color={0x666666ff}>Add screens in src/App.tsx.</Text>
			<LiquidGlassView
				interactive
				style={{ cornerRadius: 22, background: buttonBackground }}
				layout={{ marginTop: 16, paddingVertical: 12, paddingHorizontal: 20 }}
				gestureRecognizers={openDocs}>
				<Text color={colorScheme === 'dark' ? 'white' : 'black'}>Read the docs</Text>
			</LiquidGlassView>
		</View>
	)
}

function Toasts() {
	const theme = useTheme()
	const { top } = useSafeAreaInsets()
	const config = useMemo(() => JellifyToastConfig(theme), [theme])
	return <ToastHost topOffset={top} config={config} />
}

export function App() {
	const [reloader, setReloader] = useState(0)

	const handleRetry = () => setReloader((r) => r + 1)

	return (
		<ErrorBoundary reloader={reloader} onRetry={handleRetry}>
			<ThemeProvider>
				<NavigationContainer>
					<Tab.Navigator>
						<Tab.Screen
							name='Home'
							component={HomeScreen}
							options={{
								tabBarIcon: Platform.select({
									ios: { sfSymbol: 'house' },
									android: homeIcon,
								}),
							}}
						/>
						<Tab.Screen
							name='Explore'
							component={ExploreScreen}
							options={{
								tabBarIcon: Platform.select({
									ios: { sfSymbol: 'safari' },
									android: exploreIcon,
								}),
							}}
						/>
					</Tab.Navigator>
				</NavigationContainer>
				<Toasts />
			</ThemeProvider>
		</ErrorBoundary>
	)
}
