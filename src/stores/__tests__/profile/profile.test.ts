import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { default: AXIOS_INSTANCE } = await import('../../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../auth')
const { setStreamingDeviceProfile } = await import('../../profile/utils/set')
const { getDeviceProfile } = await import('../../../utils/audio/device-profiles')
const { StreamingQuality } = await import('../../../enums/audio-quality')
const { onRehydrateDeviceProfileStorage } = await import('../../profile/utils/rehydrate')
const { onJellifyStoreChange } = await import('../../profile/utils/subscribe')

const posted: unknown[] = []
let originalAdapter = AXIOS_INSTANCE.defaults.adapter
const signIn = (accessToken: string) =>
	useJellifyStore.setState({ user: { id: 'u1', name: 'jerry', accessToken } }, false)
const flush = () => new Promise((resolve) => setTimeout(resolve, 50))
const waitForPosts = async (count: number) => {
	const deadline = Date.now() + 2000
	while (posted.length < count && Date.now() < deadline)
		await new Promise((r) => setTimeout(r, 5))
}

beforeEach(() => {
	posted.length = 0
	originalAdapter = AXIOS_INSTANCE.defaults.adapter
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		posted.push(JSON.parse(config.data).DeviceProfile)
		return { data: {}, status: 204, statusText: '', headers: {}, config }
	}
	useJellifyStore.setState(
		{ server: { url: 'https://a.b/', address: 'a.b' }, user: undefined },
		false,
	)
})

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = originalAdapter
})

describe('device profile reporting', () => {
	it('posts capabilities when the streaming profile is set', async () => {
		signIn('tok')
		await flush()
		posted.length = 0
		const profile = getDeviceProfile(StreamingQuality.Low, 'stream')
		let state: object = {}
		setStreamingDeviceProfile((partial) => {
			state = partial as object
		}, profile)
		await waitForPosts(1)

		expect(state).toEqual({ deviceProfile: profile })
		expect(posted).toEqual([profile])
	})

	it('posts the rehydrated profile', async () => {
		signIn('tok')
		useJellifyStore.setState({ user: { id: 'u1', name: 'jerry', accessToken: 'tok' } }, false)
		await flush()
		posted.length = 0
		const profile = getDeviceProfile(StreamingQuality.High, 'stream')
		onRehydrateDeviceProfileStorage()({ deviceProfile: profile, setDeviceProfile: () => {} })
		onRehydrateDeviceProfileStorage()(undefined)
		await waitForPosts(1)

		expect(posted).toEqual([profile])
	})

	it('posts when a user signs in with a new access token', async () => {
		const profile = getDeviceProfile(StreamingQuality.Low, 'stream')
		const handler = onJellifyStoreChange(() => ({
			deviceProfile: profile,
			setDeviceProfile: () => {},
		}))
		const state = useJellifyStore.getState()
		const withToken = (accessToken: string) => ({
			...state,
			user: { id: 'u1', name: 'jerry', accessToken },
		})
		signIn('tok')
		handler(withToken('tok'), state)
		handler(withToken('tok2'), withToken('tok'))
		await waitForPosts(2)

		expect(posted).toEqual([profile, profile])
	})

	it('posts nothing when the access token is unchanged or absent', async () => {
		const handler = onJellifyStoreChange(() => ({
			deviceProfile: {},
			setDeviceProfile: () => {},
		}))
		signIn('tok')
		await flush()
		posted.length = 0
		const state = useJellifyStore.getState()
		handler(state, state)
		handler({ ...state, user: undefined }, state)
		await flush()

		expect(posted).toEqual([])
	})
})
