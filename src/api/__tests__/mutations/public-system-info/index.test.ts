import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useMutation: (options: unknown) => options,
}))

const { JellyfinInfo } = await import('../../../info')
const { queryClient } = await import('../../../client')
const { storage } = await import('../../../../constants/storage')
const { PublicServerInfoQueryKey } = await import('../../../queries/public-server-info/keys')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { default: useConnectToServer } = await import('../../../mutations/public-system-info')
const { connectToServer } = await import('../../../mutations/public-system-info/utils')
const { LoggingContext } = await import('../../../../utils/logging')

type Options = {
	mutationFn: (variables: { serverAddress: string }) => Promise<unknown>
	onSuccess: (
		result: { publicSystemInfoResponse: Record<string, unknown>; resolvedUrl: string },
		variables: { serverAddress: string },
	) => void
	onError: (error: Error, variables: { serverAddress: string }) => void
}

const discovery = JellyfinInfo.discovery
const candidates = [{ address: 'https://a.b/' }]

function mockDiscovery(best: unknown) {
	spyOn(discovery, 'getRecommendedServerCandidates').mockResolvedValue(candidates as never)
	spyOn(discovery, 'findBestServer').mockReturnValue(best as never)
}

beforeEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined }, false)
	queryClient.clear()
	storage.clearAll()
})

describe('connectToServer', () => {
	it('rejects a blank address', async () => {
		await expect(connectToServer('')).rejects.toThrow('Server Address not available')
	})

	it('returns the best server info and its address', async () => {
		const systemInfo = { Version: '10.10.0', ServerName: 'S' }
		mockDiscovery({ address: 'https://a.b/', systemInfo })
		expect(await connectToServer('a.b')).toEqual({
			publicSystemInfoResponse: systemInfo,
			resolvedUrl: 'https://a.b/',
		})
		expect(discovery.getRecommendedServerCandidates).toHaveBeenCalledWith('a.b')
		expect(discovery.findBestServer).toHaveBeenCalledWith(candidates)
	})

	it('fails when no server responds', async () => {
		mockDiscovery(undefined)
		await expect(connectToServer('a.b')).rejects.toThrow('Unable to connect to Jellyfin')
	})

	it('fails when the best server has no version', async () => {
		mockDiscovery({ address: 'https://a.b/', systemInfo: {} })
		await expect(connectToServer('a.b')).rejects.toThrow('Unable to connect to Jellyfin')
	})

	it('treats a whitespace address as unreachable without trimming', async () => {
		spyOn(discovery, 'getRecommendedServerCandidates').mockResolvedValue([])
		spyOn(discovery, 'findBestServer').mockReturnValue(undefined)
		await expect(connectToServer('  ')).rejects.toThrow('Unable to connect to Jellyfin')
		expect(discovery.getRecommendedServerCandidates).toHaveBeenCalledWith('  ')
	})
})

describe('useConnectToServer', () => {
	const options = (onSuccess?: (server: unknown) => void) =>
		useConnectToServer({ onSuccess }) as unknown as Options

	it('stores the server and seeds the public server info query', () => {
		const onSuccess = mock()
		const info = { Version: '10.10.0', StartupWizardCompleted: true, ServerName: 'S' }
		options(onSuccess).onSuccess(
			{ publicSystemInfoResponse: info, resolvedUrl: 'https://a.b:8920/' },
			{ serverAddress: ' a.b ' },
		)
		expect(useJellifyStore.getState().server).toEqual({
			url: 'https://a.b:8920/',
			address: ' a.b ',
		})
		expect(
			queryClient.getQueryData(
				PublicServerInfoQueryKey({ url: 'https://a.b:8920/', address: ' a.b ' }),
			),
		).toEqual(info)
		expect(onSuccess).toHaveBeenCalledWith({
			url: 'https://a.b:8920/',
			address: ' a.b ',
			publicSystemInfo: info,
		})
	})

	it('throws when the server did not respond', () => {
		expect(() =>
			options().onSuccess(
				{ publicSystemInfoResponse: {}, resolvedUrl: 'https://a.b/' },
				{ serverAddress: 'a.b' },
			),
		).toThrow('Jellyfin instance did not respond')
		expect(useJellifyStore.getState().server).toBeUndefined()
	})

	it('throws when the startup wizard has not been completed', () => {
		expect(() =>
			options().onSuccess(
				{ publicSystemInfoResponse: { Version: '10.10.0' }, resolvedUrl: 'https://a.b/' },
				{ serverAddress: 'a.b' },
			),
		).toThrow('Server has not been set up yet')
	})

	it('forgets the previous server and reports the error without the address', () => {
		useJellifyStore.getState().setServer({
			url: 'https://old/',
			address: 'old',
			publicSystemInfo: { Version: '1' },
		})
		const capture = spyOn(console, 'error').mockImplementation(() => {})
		const error = new Error('Unable to connect to Jellyfin')
		options().onError(error, { serverAddress: 'a.b' })
		expect(useJellifyStore.getState().server).toBeUndefined()
		expect(capture).toHaveBeenCalledWith(
			`Captured Error [${LoggingContext.PublicSystemInfo}]:`,
			'Unable to connect to server',
			error,
		)
		capture.mockRestore()
	})
})
