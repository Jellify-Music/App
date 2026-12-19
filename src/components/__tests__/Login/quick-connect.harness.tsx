import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	render,
	spyOn,
	waitFor,
} from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { Clipboard } from 'nitro-ui-clipboard'
import { useCopyCode } from '../../Login/quick-connect'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { toast } from 'nitro-ui-toasts'
import useJellifyStore from '../../../stores/auth'

const SERVER = 'http://quick-connect.test'

interface Request {
	method: string
	path: string
	body: unknown
	at: number
}

interface FakeServer {
	requests: Request[]
	initiate: () => { status: number; data: unknown } | Error
	connect: (secret: string) => { status: number; data: unknown } | Error
	authenticate: () => { status: number; data: unknown } | Error
}

const originalAdapter = AXIOS_INSTANCE.defaults.adapter
let server: FakeServer
let codes = 0

const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown) => {
	const response = { data, status, statusText: '', headers: {}, config }
	if (status < 400) return response
	throw new AxiosError(
		`Request failed with status code ${status}`,
		AxiosError.ERR_BAD_REQUEST,
		config,
		null,
		response,
	)
}

const adapter: AxiosAdapter = async (config) => {
	const path = new URL(config.url ?? '', SERVER).pathname
	const method = (config.method ?? 'get').toUpperCase()
	const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
	server.requests.push({ method, path, body, at: Date.now() })
	const secret = config.params?.secret as string
	const handled =
		path === '/QuickConnect/Initiate'
			? server.initiate()
			: path === '/QuickConnect/Connect'
				? server.connect(secret)
				: path === '/Users/AuthenticateWithQuickConnect'
					? server.authenticate()
					: { status: 404, data: {} }
	if (handled instanceof Error) throw handled
	return respond(config, handled.status, handled.data)
}

const approvedUser = {
	status: 200,
	data: { AccessToken: 'token', User: { Id: 'id', Name: 'demo' } },
}

function newServer(overrides: Partial<FakeServer> = {}): FakeServer {
	return {
		requests: [],
		initiate: () => {
			codes += 1
			return {
				status: 200,
				data: {
					Secret: `secret-${codes}`,
					Code: String(100000 + codes),
					Authenticated: false,
				},
			}
		},
		connect: () => ({ status: 200, data: { Authenticated: false } }),
		authenticate: () => approvedUser,
		...overrides,
	}
}

const count = (path: string) => server.requests.filter((request) => request.path === path).length

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openQuickConnect() {
	useJellifyStore.getState().setUser(undefined)
	useJellifyStore.getState().setServer({ url: SERVER, address: SERVER, publicSystemInfo: {} })
	await render(
		<QueryClientProvider client={queryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
	navigationRef.dispatch(CommonActions.navigate('QuickConnect'))
	await waitFor(() => expect(currentRouteName()).toBe('QuickConnect'))
}

beforeEach(() => {
	codes = 0
	AXIOS_INSTANCE.defaults.adapter = adapter
	spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = originalAdapter
	useJellifyStore.getState().setUser(undefined)
	useJellifyStore.getState().setServer(undefined)
	queryClient.clear()
})

describe('Quick Connect screen', () => {
	it('requests a code on mount and polls its state', async () => {
		server = newServer()
		await openQuickConnect()
		await waitFor(() => expect(count('/QuickConnect/Connect')).toBe(1))
		expect(count('/QuickConnect/Initiate')).toBe(1)
		expect(server.requests.find((r) => r.path === '/QuickConnect/Connect')).toBeDefined()
	})

	it('polls every 5 seconds until approved', async () => {
		server = newServer()
		await openQuickConnect()
		await waitFor(() => expect(count('/QuickConnect/Connect')).toBe(3), { timeout: 15000 })
		const polls = server.requests.filter((r) => r.path === '/QuickConnect/Connect')
		expect(polls[1]!.at - polls[0]!.at).toBeGreaterThan(4500)
		expect(polls[1]!.at - polls[0]!.at).toBeLessThan(6000)
		expect(polls[2]!.at - polls[1]!.at).toBeGreaterThan(4500)
		expect(polls[2]!.at - polls[1]!.at).toBeLessThan(6000)
	}, 25000)

	it('authenticates once when the code is approved and opens the app', async () => {
		server = newServer({ connect: () => ({ status: 200, data: { Authenticated: true } }) })
		await openQuickConnect()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		expect(count('/Users/AuthenticateWithQuickConnect')).toBe(1)
		expect(
			server.requests.find((r) => r.path === '/Users/AuthenticateWithQuickConnect')?.body,
		).toEqual({ Secret: 'secret-1' })
		expect(useJellifyStore.getState().user).toEqual({
			id: 'id',
			name: 'demo',
			accessToken: 'token',
		})
	})

	it('stays on the screen when the sign in is rejected', async () => {
		server = newServer({
			connect: () => ({ status: 200, data: { Authenticated: true } }),
			authenticate: () => ({ status: 200, data: { AccessToken: 'token' } }),
		})
		const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')
		await openQuickConnect()
		await waitFor(() =>
			expect(show).toHaveBeenCalledWith(
				expect.objectContaining({ title: 'Unable to sign in with Quick Connect' }),
			),
		)
		expect(currentRouteName()).toBe('QuickConnect')
		expect(useJellifyStore.getState().user).toBeUndefined()
	})

	it('requests a new code when the state query fails', async () => {
		let connects = 0
		server = newServer({
			connect: () => {
				connects += 1
				return connects === 1
					? new AxiosError('Network Error', AxiosError.ERR_NETWORK)
					: { status: 200, data: { Authenticated: false } }
			},
		})
		await openQuickConnect()
		await waitFor(() => expect(count('/QuickConnect/Initiate')).toBe(2))
		await waitFor(() =>
			expect(
				server.requests.some((r) => r.path === '/QuickConnect/Connect' && connects >= 2),
			).toBe(true),
		)
	})

	it('shows the error toast and does not poll when Quick Connect is disabled', async () => {
		server = newServer({ initiate: () => ({ status: 401, data: {} }) })
		const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')
		await openQuickConnect()
		await waitFor(() =>
			expect(show).toHaveBeenCalledWith(
				expect.objectContaining({
					preset: 'error',
					title: 'Unable to initiate Quick Connect',
					message: 'Request failed with status code 401',
				}),
			),
		)
		expect(count('/QuickConnect/Connect')).toBe(0)
	})

	it('copies the code, shows the toast and resets the icon after 1.5 seconds', async () => {
		Clipboard.clear()
		const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')
		let latest: ReturnType<typeof useCopyCode> | undefined
		function Probe() {
			latest = useCopyCode('123456')
			return null
		}
		await render(<Probe />)
		expect(latest!.copyIconName).toBe('clipboard-outline')

		latest!.onCodePress()

		expect(Clipboard.hasString()).toBe(true)
		expect(show).toHaveBeenCalledWith({ preset: 'info', title: 'Copied to clipboard' })
		await waitFor(() => expect(latest!.copyIconName).toBe('check'))
		await new Promise((resolve) => setTimeout(resolve, 1200))
		expect(latest!.copyIconName).toBe('check')
		await waitFor(() => expect(latest!.copyIconName).toBe('clipboard-outline'))
	})
})
