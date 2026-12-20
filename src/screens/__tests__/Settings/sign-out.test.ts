import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

const realReact = await import('react')
const dispatch = mock((_action: unknown) => {})
const calls: string[] = []

type Button = { text?: string; style?: string; onPress?: () => void }
const alert = mock(
	(_title: string, _message?: string, _buttons?: Button[], _options?: unknown) => {},
)

mock.module('react', () => {
	const patched = {
		...realReact,
		useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
		useRef: (current: unknown) => ({ current }),
		useCallback: (fn: unknown) => fn,
		useDebugValue: () => {},
		useMemo: (fn: () => unknown) => fn(),
	}
	return { ...patched, default: patched }
})
mock.module('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string, options?: { server?: string }) =>
			options?.server ? `${key}:${options.server}` : key,
	}),
}))
mock.module('app-alert', () => ({ Alert: { alert } }))
mock.module('../../navigation', () => ({
	default: { dispatch: (action: unknown) => dispatch(action) },
}))
mock.module('../../../api/queries/public-server-info', () => ({
	usePublicServerInfo: () => ({ data: { ServerName: 'Fixture' } }),
}))

const { TrackPlayer, DownloadManager } = await import('nitro-ui-player')
const { storage } = await import('../../../constants/storage')
const { queryClient } = await import('../../../api/client')
const { default: useJellifyStore } = await import('../../../stores/auth')
const { usePlayerQueueStore } = await import('../../../stores/player/queue')
const images = await import('../../../services/storage/images')
const { useConfirmSignOut } = await import('../../Settings/sign-out')

function confirm() {
	useConfirmSignOut()()
	const [title, , buttons, options] = alert.mock.calls.at(-1)!
	return { title, buttons: buttons!, options }
}

beforeEach(() => {
	calls.length = 0
	alert.mockClear()
	dispatch.mockClear()
	useJellifyStore.setState({
		server: { url: 'http://a/', address: 'a' },
		user: { id: 'u', name: 'demo', accessToken: 't' },
		library: { musicLibraryId: 'l', musicLibraryName: 'Music' },
	})
	storage.set('some-key', 'value')
})

describe('useConfirmSignOut', () => {
	it('asks in a cancelable system alert titled with the public server name', () => {
		const { title, buttons, options } = confirm()
		expect(title).toBe('settings.signOutConfirm:Fixture')
		expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
			{ text: 'common.cancel', style: 'cancel' },
			{ text: 'settings.signOut', style: 'destructive' },
		])
		expect(options).toEqual({ cancelable: true })
	})

	it('cancel clears nothing', () => {
		confirm().buttons[0]!.onPress?.()
		expect(dispatch).not.toHaveBeenCalled()
		expect(useJellifyStore.getState().user).toBeDefined()
		expect(storage.getString('some-key')).toBe('value')
	})

	it('signs out in upstream order', async () => {
		spyOn(TrackPlayer, 'pause').mockImplementation(async () => {
			calls.push('pause')
		})
		spyOn(DownloadManager, 'deleteAllDownloads').mockImplementation(async () => {
			calls.push('deleteAllDownloads')
		})
		spyOn(usePlayerQueueStore.getState(), 'setQueue').mockImplementation(() => {
			calls.push('resetQueue')
		})
		spyOn(queryClient, 'clear').mockImplementation(() => {
			calls.push('queryClient.clear')
		})
		spyOn(storage, 'clearAll').mockImplementation(() => {
			calls.push('storage.clearAll')
		})
		spyOn(images, 'clearImageCache').mockImplementation(async () => {
			calls.push('clearImageCache')
		})
		dispatch.mockImplementation((action: unknown) => {
			calls.push(`dispatch:${(action as { type: string }).type}`)
		})

		confirm().buttons[1]!.onPress!()

		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(calls).toEqual([
			'pause',
			'dispatch:NAVIGATE',
			'dispatch:RESET',
			'deleteAllDownloads',
			'resetQueue',
			'queryClient.clear',
			'storage.clearAll',
			'clearImageCache',
		])
		expect(dispatch.mock.calls[0]![0]).toMatchObject({
			payload: { name: 'Login', params: { screen: 'ServerAddress' } },
		})
		expect(dispatch.mock.calls[1]![0]).toMatchObject({
			payload: {
				index: 0,
				routes: [{ name: 'Login', params: { screen: 'ServerAddress' } }],
			},
		})
		const state = useJellifyStore.getState()
		expect([state.server, state.user, state.library]).toEqual([undefined, undefined, undefined])
	})
})
