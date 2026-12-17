import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { default: useJellifyStore } = await import('../../../../../stores/auth')
const { getItemImageUrl } = await import('../../../../queries/image/utils/index')
const { default: getUserImageUrl } = await import('../../../../queries/image/utils/avatar')

describe('getUserImageUrl', () => {
	beforeEach(() => {
		useJellifyStore.setState({ server: undefined, user: undefined })
	})

	it('returns undefined without a server', () => {
		expect(getUserImageUrl()).toBeUndefined()
	})

	it('returns undefined without a user', () => {
		useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' } })

		expect(getUserImageUrl()).toBeUndefined()
	})

	it('builds the user image url with the avatar size and quality', () => {
		useJellifyStore.setState({
			server: { url: 'https://a.b', address: 'a.b' },
			user: { id: 'user-1', name: 'n', accessToken: 'tok' },
		})

		expect(getUserImageUrl()).toBe(
			'https://a.b/Users/user-1/Images/Primary?maxWidth=200&maxHeight=200&quality=90',
		)
	})
})

describe('getItemImageUrl against the real SDK', () => {
	beforeEach(() => {
		useJellifyStore.setState({
			server: { url: 'https://a.b', address: 'a.b' },
			user: { id: 'user-1', name: 'n', accessToken: 'tok' },
		})
	})

	it('orders the query as tag, maxWidth, maxHeight, quality, format', () => {
		expect(
			getItemImageUrl({ Id: 'item', ImageTags: { Primary: 'abc' } }, ImageType.Primary, {
				maxWidth: 250,
				maxHeight: 250,
				quality: 100,
			}),
		).toBe(
			'https://a.b/Items/item/Images/Primary?tag=abc&maxWidth=250&maxHeight=250&quality=100&format=Webp',
		)
	})

	it('omits the tag when the fallback has none', () => {
		expect(getItemImageUrl({ Id: 'item' }, ImageType.Primary)).toBe(
			'https://a.b/Items/item/Images/Primary?maxWidth=200&maxHeight=200&quality=90&format=Webp',
		)
	})
})
