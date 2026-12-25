import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import { OTAUpdateManager } from 'app-ota'
import jsxRuntime from 'react/jsx-runtime'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { SPECIAL_THANKS } from '../../../configs/messaging/special-thanks'
import pkg from '../../../../package.json'
import {
	hasPress,
	press,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
	viewOfTestID,
	viewsColored,
} from '../../../__tests__/support/press'
import { SEPARATOR_HEIGHT } from '../../../components/Global/components/separator'
import { displayScale } from '../../../__tests__/support/row-height'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const PATRONS = [
	{ fullName: 'Zoe Patron' },
	{ fullName: 'adam Patron' },
	{ fullName: 'Mia Patron' },
]
const SERVER_THANKS = [{ fullName: 'Server Thanks' }]
const PATRONS_API = 'https://patrons.jellify.app/api/v1'

const testIDs = [
	'settings-screen-about',
	'jellify-version-text',
	'jellify-source-link',
	'jellify-privacy-link',
	'jellify-report-issue',
	'jellify-join-discord',
	'jellify-wall-of-fame',
	'jellify-sponsors-link',
	'jellify-patreon-link',
	'jellify-ko-fi-link',
]

const links = [
	'Source',
	'Privacy Policy',
	'Update',
	'Report Issue',
	'Join Discord',
	'Sponsors',
	'Patreon',
	'Ko-fi',
]

type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const seenTestIDs = new Set<string>()
const seenTexts: string[] = []

function recordElements() {
	seenTestIDs.clear()
	seenTexts.length = 0
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as { testID?: string; children?: unknown } | undefined
			if (props?.testID) seenTestIDs.add(props.testID)
			if (typeof props?.children === 'string') seenTexts.push(props.children)
			return next(...args)
		}
	}
}

function lastIndexOf(text: string) {
	return seenTexts.lastIndexOf(text)
}

let client: QueryClient
const restores: (() => void)[] = []

function stubPatronsApi(respond: (path: string) => Partial<Response>) {
	const original = globalThis.fetch
	const stub = spyOn(globalThis, 'fetch').mockImplementation(((
		input: Parameters<typeof fetch>[0],
		init?: RequestInit,
	) => {
		const url = String(input)
		if (url.startsWith(PATRONS_API))
			return Promise.resolve(respond(url.slice(PATRONS_API.length)))
		return original(input, init)
	}) as typeof fetch)
	restores.push(() => stub.mockRestore())
	return stub
}

const serveLists = (path: string): Partial<Response> => ({
	ok: true,
	status: 200,
	json: () => Promise.resolve(path === '/patrons' ? PATRONS : SERVER_THANKS),
})

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openAbout() {
	recordPresses()
	recordElements()
	useJellifyStore.getState().setUser(user)
	client = new QueryClient()
	await render(
		<QueryClientProvider client={client}>
			<ThemeProvider>
				<Root />
			</ThemeProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	await waitFor(() => expect(hasPress('About')).toBe(true))
	press('About')
	resetPresses()
	await waitFor(() => expect(currentRouteName()).toBe('About'))
	await waitFor(() => expect(hasPress('Ko-fi')).toBe(true))
}

afterEach(() => {
	while (restores.length) restores.pop()!()
	stopRecordingPresses()
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	useJellifyStore.getState().setUser(undefined)
})

describe('About screen', () => {
	it('renders the version, caption, links and testIDs', async () => {
		stubPatronsApi(serveLists)
		await openAbout()

		for (const id of testIDs) expect(seenTestIDs.has(id)).toBe(true)
		for (const label of links) expect(hasPress(label)).toBe(true)
		for (const text of [
			'Jellify',
			pkg.version,
			'Caught a bug?',
			'Wall of Fame',
			'Special Thanks',
		])
			expect(seenTexts).toContain(text)
		expect(seenTexts.some((text) => text.startsWith('OTA Version'))).toBe(false)
	})

	it("ends the first box one separator short of its content, as upstream's Separator", async () => {
		stubPatronsApi(serveLists)
		await openAbout()
		const link = viewOfTestID('jellify-join-discord')!.getFrameInWindow()
		const screen = viewOfTestID('settings-screen-about')!.getFrameInWindow()
		// The Settings screen below stays mounted and its cards share this border colour, so take the
		// box that starts the About screen
		const box = viewsColored('borderColor', 'borderColor')
			.map((view) => view.getFrameInWindow())
			.find((frame) => frame.x === screen.x && frame.y === screen.y)!
		const below = box.y + box.height - (link.y + link.height)
		const upstream = 18 + 2 - SEPARATOR_HEIGHT
		expect(Math.abs(below - upstream) * displayScale).toBeLessThanOrEqual(1)
	})

	it('lists patrons sorted by name and swaps the bundled special thanks for the server list', async () => {
		const stub = stubPatronsApi(serveLists)
		await openAbout()

		await waitFor(() => expect(lastIndexOf('Server Thanks')).toBeGreaterThan(-1))
		await waitFor(() => expect(lastIndexOf('Mia Patron')).toBeGreaterThan(-1))
		expect(lastIndexOf('adam Patron')).toBeLessThan(lastIndexOf('Mia Patron'))
		expect(lastIndexOf('Mia Patron')).toBeLessThan(lastIndexOf('Zoe Patron'))
		expect(client.getQueryData(['Patrons'])).toEqual([
			{ fullName: 'adam Patron' },
			{ fullName: 'Mia Patron' },
			{ fullName: 'Zoe Patron' },
		])
		expect(client.getQueryData(['SpecialThanks'])).toEqual(SERVER_THANKS)

		const urls = stub.mock.calls.map(([input]) => String(input))
		expect(urls).toContain(`${PATRONS_API}/patrons`)
		expect(urls).toContain(`${PATRONS_API}/special-thanks`)
	})

	it('keeps the bundled special thanks when the request fails', async () => {
		const stub = stubPatronsApi(() => ({ ok: false, status: 500 }))
		await openAbout()

		await waitFor(() =>
			expect(
				stub.mock.calls.some(([input]) => String(input).endsWith('/special-thanks')),
			).toBe(true),
		)
		for (const { fullName } of SPECIAL_THANKS) expect(seenTexts).toContain(fullName)
		expect(client.getQueryData(['SpecialThanks'])).toEqual(SPECIAL_THANKS)
		expect(seenTexts).not.toContain('Zoe Patron')
	})

	it('Update downloads the OTA bundle and alerts when none is available', async () => {
		stubPatronsApi(serveLists)
		const download = spyOn(OTAUpdateManager.prototype, 'downloadUpdate').mockImplementation(
			() => Promise.reject(new Error('no update')),
		)
		const alert = spyOn(Alert, 'alert').mockImplementation(() => {})
		restores.push(
			() => download.mockRestore(),
			() => alert.mockRestore(),
		)
		await openAbout()

		press('Update')
		await waitFor(() => expect(alert.mock.calls.length).toBe(1))
		expect(download.mock.calls.length).toBe(1)
		expect(alert.mock.lastCall?.[0]).toBe('Update not available')
	})
})
