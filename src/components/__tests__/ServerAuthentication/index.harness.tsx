import { QueryClientProvider } from '@tanstack/react-query'
import { NavigationContext } from '@react-navigation/core'
import { AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { View, useKeyboardInset, useSafeAreaInsets, type ViewRef } from 'nitro-ui-renderer'
import ServerAuthentication, { useSignIn } from '../../ServerAuthentication'
import { LoginContainer } from '../../../providers/Login'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { queryClient } from '../../../api/client'
import useJellifyStore from '../../../stores/auth'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { IS_MAESTRO_BUILD } from '../../../configs/config'
import { textInputByTestID } from '../../../__tests__/support/text-inputs'
import {
	propsOfType,
	recordPresses,
	stopRecordingPresses,
	viewOfProps,
	viewOfTestID,
} from '../../../__tests__/support/press'
import { displayScale } from '../../../__tests__/support/row-height'
import { spaceTokens } from '../../../theme/tokens'
import { SEPARATOR_HEIGHT } from '../../Global/components/separator'

const navigate = fn()
const originalAdapter = AXIOS_INSTANCE.defaults.adapter

let requests: InternalAxiosRequestConfig[] = []
let respond: (config: InternalAxiosRequestConfig) => { status: number; data: unknown }
let form: ReturnType<typeof useSignIn>

function wrap(children: React.ReactNode) {
	return (
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<NavigationContext.Provider value={{ navigate } as never}>
					{children}
				</NavigationContext.Provider>
			</ThemeProvider>
		</QueryClientProvider>
	)
}

function InsetsProbe({ onInsets }: { onInsets: (keyboard: number, bottom: number) => void }) {
	const keyboard = useKeyboardInset()
	const { bottom } = useSafeAreaInsets()
	onInsets(keyboard, bottom)
	return null
}

function FormProbe() {
	form = useSignIn()
	return <View layout={{ width: 1, height: 1 }} />
}

async function renderForm() {
	await render(wrap(<FormProbe />))
	await waitFor(() => expect(form).toBeDefined())
}

const signIns = () => requests.filter((request) => request.url?.includes('AuthenticateByName'))

const settle = () => new Promise((resolve) => setTimeout(resolve, 300))

beforeEach(() => {
	navigate.mockClear()
	requests = []
	respond = () => ({
		status: 200,
		data: { AccessToken: 'token', User: { Id: 'user-id', Name: 'jellify' } },
	})
	AXIOS_INSTANCE.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
		requests.push(config)
		const { status, data } = respond(config)
		return { data, status, statusText: '', headers: new AxiosHeaders(), config }
	}) as AxiosAdapter
	useJellifyStore.getState().setServer({
		url: 'https://jellyfin.test',
		address: 'jellyfin.test',
		publicSystemInfo: { Version: '10.10.0', ServerName: 'Test Server' },
	})
})

afterEach(() => {
	stopRecordingPresses()
	AXIOS_INSTANCE.defaults.adapter = originalAdapter
	useJellifyStore.getState().setUser(undefined)
	useJellifyStore.getState().setServer(undefined)
})

describe('ServerAuthentication', () => {
	it('renders the sign in form', async () => {
		let screen: ViewRef | null = null
		await render(
			wrap(
				<View
					ref={(node) => {
						screen = node
					}}
					layout={{ flex: 1 }}>
					<ServerAuthentication />
				</View>,
			),
		)
		await waitFor(() => expect(screen!.getFrame().height).toBeGreaterThan(0))
	})

	it("gives the Separator its 1 pt in the form, as upstream's in a column of definite height", async () => {
		recordPresses()
		await render(
			wrap(
				<View layout={{ width: 402, height: 800 }}>
					<ServerAuthentication />
				</View>,
			),
		)
		await waitFor(() => expect(viewOfTestID('sign_in_button')).toBeDefined())
		await settle()
		const signIn = viewOfTestID('sign_in_button')!.getFrameInWindow()
		const quickConnect = propsOfType(View)
			.filter(
				(props) =>
					!props.testID &&
					String(props.className).startsWith('flex-row items-center justify-center'),
			)
			.map((props) => viewOfProps(props)!.getFrameInWindow())
			.find((frame) => frame.y > signIn.y)!

		const between = quickConnect.y - (signIn.y + signIn.height)
		const upstream = 2 * spaceTokens['4'] + SEPARATOR_HEIGHT
		expect(Math.abs(between - upstream) * displayScale).toBeLessThanOrEqual(1)
	})

	it('keeps the form at the bottom of the screen without raising the keyboard', async () => {
		let root: ViewRef | null = null
		let screen: ViewRef | null = null
		let keyboard = -1
		let bottom = -1
		await render(
			wrap(
				<View
					ref={(node) => {
						root = node
					}}
					layout={{ flex: 1 }}>
					<LoginContainer>
						<InsetsProbe
							onInsets={(keyboardInset, bottomInset) => {
								keyboard = keyboardInset
								bottom = bottomInset
							}}
						/>
						<View
							ref={(node) => {
								screen = node
							}}
							layout={{ flex: 1 }}>
							<ServerAuthentication />
						</View>
					</LoginContainer>
				</View>,
			),
		)
		await waitFor(() => expect(screen!.getFrame().height).toBeGreaterThan(0))
		await settle()
		await settle()
		expect(keyboard).toBe(0)
		const frame = screen!.getFrameInWindow()
		const rootFrame = root!.getFrameInWindow()
		expect(frame.y + frame.height).toBeCloseTo(rootFrame.y + rootFrame.height - bottom, 0)
	})

	it('signs in with an empty password when only a username is entered', async () => {
		await renderForm()

		form.setUsername('jellify')
		await waitFor(() => expect(form.username).toBe('jellify'))
		form.onSubmitEditing()

		await waitFor(() => expect(signIns()).toHaveLength(1))
		expect(JSON.parse(signIns()[0]!.data)).toEqual({ Username: 'jellify', Pw: '' })
	})

	it('stores the user and opens the tabs after signing in', async () => {
		await renderForm()

		form.setUsername('jellify')
		await waitFor(() => expect(form.username).toBe('jellify'))
		form.onSubmitEditing()

		await waitFor(() => expect(navigate).toHaveBeenCalledWith('Tabs'))
		expect(useJellifyStore.getState().user).toEqual({
			id: 'user-id',
			name: 'jellify',
			accessToken: 'token',
		})
	})

	it('sends the password that was entered', async () => {
		await renderForm()

		form.setUsername('jellify')
		form.setPassword('secret')
		await waitFor(() => expect(form.password).toBe('secret'))
		form.onSubmitEditing()

		await waitFor(() => expect(signIns()).toHaveLength(1))
		expect(JSON.parse(signIns()[0]!.data)).toEqual({ Username: 'jellify', Pw: 'secret' })
	})

	it('does not attempt to sign in without a username', async () => {
		await renderForm()

		form.onSubmitEditing()

		form.setUsername('jellify')
		await waitFor(() => expect(form.username).toBe('jellify'))
		form.setUsername('')
		await waitFor(() => expect(form.username).toBe(''))
		form.onSubmitEditing()

		await settle()
		expect(signIns()).toHaveLength(0)
	})

	it('stays on the screen without a user after invalid credentials', async () => {
		respond = () => ({ status: 401, data: {} })
		await renderForm()

		form.setUsername('jellify')
		await waitFor(() => expect(form.username).toBe('jellify'))
		form.onSubmitEditing()

		await waitFor(() => expect(signIns()).toHaveLength(1))
		await settle()
		expect(navigate).not.toHaveBeenCalled()
		expect(useJellifyStore.getState().user).toBeUndefined()
	})

	it('masks the password always and the username only in Maestro builds, blacked out there', async () => {
		await render(wrap(<ServerAuthentication />))
		await waitFor(() => expect(textInputByTestID('password_input')).toBeDefined())

		const username = textInputByTestID('username_input')!
		const password = textInputByTestID('password_input')!
		expect(password.secureTextEntry).toBe(true)
		expect(username.secureTextEntry).toBe(IS_MAESTRO_BUILD)
		if (IS_MAESTRO_BUILD) {
			expect(username.color).toBe(0x000000ff)
			expect(password.color).toBe(0x000000ff)
		} else {
			expect(username.color).not.toBe(0x000000ff)
		}
	})
})
