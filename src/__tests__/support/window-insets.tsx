import type { ReactNode } from 'react'
import { expect, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ScrollViewContent, useRootContext } from 'nitro-ui-renderer'
import { WindowSafeAreaProvider, useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import Root from '../../screens'
import navigationRef from '../../screens/navigation'
import useJellifyStore from '../../stores/auth'
import { propsOfType, recordPresses, resetPresses } from './press'

type Insets = ReturnType<typeof useWindowSafeAreaInsets>

let windowInsets: Insets | undefined
let windowView: ReturnType<typeof useRootContext>['view'] | undefined

function Probe() {
	windowInsets = useWindowSafeAreaInsets()
	windowView = useRootContext().view
	return null
}

/** The window safe-area provider App.tsx mounts, recording the insets it hands out. */
export function WithWindowSafeArea({ children }: { children: ReactNode }) {
	return (
		<WindowSafeAreaProvider>
			<Probe />
			{children}
		</WindowSafeAreaProvider>
	)
}

export function recordedWindowInsets(): Insets {
	if (!windowInsets) throw new Error('WithWindowSafeArea has not rendered')
	return windowInsets
}

/** The height of the app's root view, which fills the window. */
export function recordedWindowHeight(): number {
	if (!windowView) throw new Error('WithWindowSafeArea has not rendered')
	return windowView.getFrame().height
}

/** The frame of the app's root view in window coordinates. */
export function recordedWindowFrame() {
	if (!windowView) throw new Error('WithWindowSafeArea has not rendered')
	return windowView.getFrameInWindow()
}

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

/** Renders the app signed in and opens a Settings stack route, recording only what that route renders. */
export async function openSettingsRoute(route: string) {
	recordPresses()
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<WithWindowSafeArea>
				<Root />
			</WithWindowSafeArea>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	resetPresses()
	navigationRef.dispatch(CommonActions.navigate(route))
	await waitFor(() => expect(currentRouteName()).toBe(route))
}

/** The bottom padding of every `ScrollViewContent` rendered since the last reset. */
export function scrollContentBottomPaddings() {
	return propsOfType(ScrollViewContent).map(
		(props) => (props.layout as { paddingBottom?: number } | undefined)?.paddingBottom,
	)
}
