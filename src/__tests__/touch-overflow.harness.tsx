import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { View } from 'nitro-ui-renderer'
import Icon from '../components/Global/components/icon'
import { ThemeProvider } from '../theme/ThemeProvider'
import Root from '../screens'
import navigationRef from '../screens/navigation'
import useJellifyStore from '../stores/auth'
import { WithWindowSafeArea, recordedWindowFrame } from './support/window-insets'
import { FIXTURE_ADDRESS, FIXTURE_SERVER } from './support/swipe'
import {
	deadTouchBands,
	recordTouchTargets,
	stopRecordingTouchTargets,
	touchTargetRecognizers,
} from './support/touch-targets'

type Screen = { route: string; params?: object }
type Auth = { AccessToken: string; User: { Id: string } }

const SETTINGS_ROUTES = [
	'Playback',
	'Appearance',
	'Gestures',
	'Account',
	'PrivacyDeveloper',
	'About',
]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

beforeEach(() => {
	recordTouchTargets()
})

afterEach(() => {
	stopRecordingTouchTargets()
	useJellifyStore.getState().setUser(undefined)
})

async function signIn() {
	const auth = (await fetch(`${FIXTURE_SERVER}/Users/AuthenticateByName`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization:
				'MediaBrowser Client="Jellify", Device="touch-overflow", DeviceId="touch-overflow", Version="1.0"',
		},
		body: JSON.stringify({ Username: 'demo', Pw: '' }),
	}).then((response) => response.json())) as { AccessToken: string; User: { Id: string } }
	useJellifyStore.getState().setServer({
		url: FIXTURE_SERVER,
		address: FIXTURE_ADDRESS,
		publicSystemInfo: {},
	})
	useJellifyStore
		.getState()
		.setUser({ id: auth.User.Id, name: 'demo', accessToken: auth.AccessToken })
	return auth
}

async function firstItem(auth: Awaited<ReturnType<typeof signIn>>, path: string) {
	const response = (await fetch(`${FIXTURE_SERVER}${path}`, {
		headers: { Authorization: `MediaBrowser Token="${auth.AccessToken}"` },
	}).then((result) => result.json())) as { Items: BaseItemDto[] }
	expect(response.Items.length).toBeGreaterThan(0)
	return response.Items[0]!
}

async function deadBandsOn(
	screens: (auth: Awaited<ReturnType<typeof signIn>>) => Promise<Screen[]>,
) {
	const auth = await signIn()
	const targets = await screens(auth)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<WithWindowSafeArea>
				<Root />
			</WithWindowSafeArea>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	const dead: string[] = []
	for (const { route, params } of targets) {
		if (SETTINGS_ROUTES.includes(route)) {
			navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
			await sleep(1000)
		}
		navigationRef.dispatch(CommonActions.navigate(route, params))
		await sleep(3500)
		expect(touchTargetRecognizers().length).toBeGreaterThan(0)
		const window = recordedWindowFrame()
		const screen = {
			left: window.x,
			top: window.y,
			right: window.x + window.width,
			bottom: window.y + window.height,
		}
		for (const band of deadTouchBands(screen)) {
			const widest = Math.max(band.left, band.top, band.right, band.bottom)
			const { left, top, right, bottom } = band.frame
			dead.push(
				`${route}: touch target ${[left, top, right, bottom].map((n) => n.toFixed(1)).join(',')} lies ${widest.toFixed(1)} pt outside the views that clip it`,
			)
		}
	}
	return dead
}

const screensOf = (routes: readonly string[]) => async () => routes.map((route) => ({ route }))

const EVERYWHERE = { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6 }

async function bandsOutsideParent(overflow: 'visible' | 'hidden') {
	await render(
		<ThemeProvider>
			<View layout={{ marginTop: 100, marginLeft: 100, flexDirection: 'row' }}>
				<View layout={{ overflow }}>
					<Icon name='heart' onPress={() => {}} />
				</View>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(touchTargetRecognizers().length).toBeGreaterThan(0))
	return deadTouchBands(EVERYWHERE)
}

describe('dead touch bands of a hit area outside its parent', () => {
	it('are reported when the parent clips', async () => {
		const bands = await bandsOutsideParent('hidden')
		expect(bands.length).toBe(1)
		expect(Math.max(bands[0]!.left, bands[0]!.right)).toBeGreaterThan(5)
	})

	it('are not reported when the parent does not clip', async () => {
		expect(await bandsOutsideParent('visible')).toEqual([])
	})
})

describe('touch targets inside their ancestors', () => {
	it('tab screens have no dead band', async () => {
		expect(
			await deadBandsOn(screensOf(['HomeTab', 'LibraryTab', 'SearchTab', 'DiscoverTab'])),
		).toEqual([])
	}, 60_000)

	it('settings screens have no dead band', async () => {
		expect(await deadBandsOn(screensOf(['SettingsTab', ...SETTINGS_ROUTES]))).toEqual([])
	}, 90_000)

	it('album, playlist and artist screens have no dead band', async () => {
		const screens = async (auth: Awaited<ReturnType<typeof signIn>>) => {
			const user = `userId=${auth.User.Id}&Recursive=true&Limit=1`
			return [
				{
					route: 'Album',
					params: {
						album: await firstItem(auth, `/Items?${user}&IncludeItemTypes=MusicAlbum`),
					},
				},
				{
					route: 'Playlist',
					params: {
						playlist: await firstItem(auth, `/Items?${user}&IncludeItemTypes=Playlist`),
					},
				},
				{
					route: 'Artist',
					params: {
						artist: await firstItem(auth, `/Artists?userId=${auth.User.Id}&Limit=1`),
					},
				},
			]
		}
		expect(await deadBandsOn(screens)).toEqual([])
	}, 90_000)
})
