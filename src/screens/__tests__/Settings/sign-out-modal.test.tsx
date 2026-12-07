import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import type { ReactElement } from 'react'

const realReact = await import('react')
const goBack = mock(() => {})
const dispatch = mock((_action: unknown) => {})
const calls: string[] = []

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
	useTranslation: () => ({ t: (key: string) => key }),
}))
mock.module('../../../components/Global/utils/button', () => ({ default: () => null }))
mock.module('../../../components/Global/components/icon', () => ({ default: () => null }))
mock.module('../../../components/Global/components/text', () => ({ default: () => null }))
mock.module('nitro-ui-navigation', () => ({ useNavigation: () => ({ goBack }) }))
mock.module('../../navigation', () => ({
	default: { dispatch: (action: unknown) => dispatch(action) },
}))
mock.module('../../../providers/WindowSafeArea', () => ({
	useSheetSafeAreaViewInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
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
const { default: SignOutModal } = await import('../../Settings/sign-out-modal')

type Element = ReactElement<{ children?: unknown; testID?: string; onPress?: () => unknown }>

function find(node: unknown, testID: string): Element | undefined {
	if (!node || typeof node !== 'object') return undefined
	if (Array.isArray(node)) {
		for (const child of node) {
			const found = find(child, testID)
			if (found) return found
		}
		return undefined
	}
	const element = node as Element
	if (element.props?.testID === testID) return element
	return find(element.props?.children, testID)
}

function titleOf(node: unknown): string | undefined {
	if (typeof node === 'string') return node.startsWith('Sign out of') ? node : undefined
	if (Array.isArray(node)) return node.map(titleOf).find(Boolean)
	if (node && typeof node === 'object') return titleOf((node as Element).props?.children)
	return undefined
}

beforeEach(() => {
	calls.length = 0
	goBack.mockClear()
	dispatch.mockClear()
	useJellifyStore.setState({
		server: { url: 'http://a/', address: 'a' },
		user: { id: 'u', name: 'demo', accessToken: 't' },
		library: { musicLibraryId: 'l', musicLibraryName: 'Music' },
	})
	storage.set('some-key', 'value')
})

describe('SignOutModal', () => {
	it('renders the hard-coded English title with the public server name', () => {
		expect(titleOf(SignOutModal())).toBe('Sign out of Fixture?')
	})

	it('cancel goes back without clearing anything', () => {
		const tree = SignOutModal()
		find(tree, 'sign-out-cancel-button')!.props.onPress!()
		expect(goBack).toHaveBeenCalledTimes(1)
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
		goBack.mockImplementation(() => {
			calls.push('goBack')
		})
		dispatch.mockImplementation((action: unknown) => {
			calls.push(`dispatch:${(action as { type: string }).type}`)
		})

		await find(SignOutModal(), 'sign-out-button')!.props.onPress!()

		expect(calls).toEqual([
			'pause',
			'goBack',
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
