import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import type { JellifyUser } from '../../../../types/JellifyUser'
import { TrackPlayer, resetNitroPlayerMock } from '../../../../../tests/mocks/nitro-ui-player'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const captureError = mock((..._args: unknown[]) => {})
const logging = await import('../../../../utils/logging')
mock.module('../../../../utils/logging', () => ({ ...logging, captureError }))

const setFavorite = mock(async (..._args: unknown[]) => {})
mock.module('../../../../api/mutations/favorite', () => ({ setFavorite }))

const fetchUserData = mock(async (..._args: unknown[]): Promise<{ IsFavorite?: boolean }> => ({
	IsFavorite: true,
}))
mock.module('../../../../api/queries/user-data/utils', () => ({ default: fetchUserData }))

const { default: useJellifyStore } = await import('../../../../stores/auth')
const { queryClient } = await import('../../../../api/client')
const { default: UserDataQueryKey } = await import('../../../../api/queries/user-data/keys')
const { notificationButtons, onNotificationButtonPress, syncFavoriteButton } =
	await import('../../../player/utils/favorite-button')

const user = { id: 'user' } as JellifyUser

const track = (id: string) =>
	({ id, extraPayload: { item: JSON.stringify({ Id: id }) } }) as unknown as TrackItem

queryClient.setDefaultOptions({
	queries: { ...queryClient.getDefaultOptions().queries, retry: false },
})

beforeEach(() => {
	resetNitroPlayerMock()
	useJellifyStore.setState({ user })
	queryClient.clear()
	captureError.mockClear()
	setFavorite.mockClear()
	setFavorite.mockImplementation(async () => {})
	fetchUserData.mockClear()
	fetchUserData.mockImplementation(async () => ({ IsFavorite: true }))
})

describe('notificationButtons', () => {
	test('declares the favorite button for Android, the lock screen and CarPlay', () => {
		expect(notificationButtons).toEqual({
			android: [
				{ id: 'favorite', title: 'Favorite', icon: 'heart', activeIcon: 'heart_filled' },
			],
			ios: {
				lockScreen: [{ id: 'favorite', title: 'Favorite', command: 'like' }],
				carPlay: [{ id: 'favorite', icon: 'heart', activeIcon: 'heart.fill' }],
			},
		})
	})
})

describe('syncFavoriteButton', () => {
	test('shows a favorite track as active', async () => {
		await syncFavoriteButton(track('a'))

		expect(TrackPlayer.setNotificationButtonState).toHaveBeenCalledWith({
			buttonId: 'favorite',
			trackIds: ['a'],
			isActive: true,
		})
	})

	test('shows a track without user data flag as inactive', async () => {
		fetchUserData.mockImplementation(async () => ({}))

		await syncFavoriteButton(track('a'))

		expect(TrackPlayer.setNotificationButtonState).toHaveBeenCalledWith({
			buttonId: 'favorite',
			trackIds: ['a'],
			isActive: false,
		})
	})

	test('reads fresh cached user data without fetching', async () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'a'), { Key: 'k', IsFavorite: false })

		await syncFavoriteButton(track('a'))

		expect(fetchUserData).not.toHaveBeenCalled()
		expect(TrackPlayer.setNotificationButtonState).toHaveBeenCalledWith({
			buttonId: 'favorite',
			trackIds: ['a'],
			isActive: false,
		})
	})

	test('does nothing without a user', async () => {
		useJellifyStore.setState({ user: undefined })

		await syncFavoriteButton(track('a'))

		expect(fetchUserData).not.toHaveBeenCalled()
		expect(TrackPlayer.setNotificationButtonState).not.toHaveBeenCalled()
	})

	test('does nothing without a track id', async () => {
		await syncFavoriteButton({ id: '' } as TrackItem)

		expect(fetchUserData).not.toHaveBeenCalled()
		expect(TrackPlayer.setNotificationButtonState).not.toHaveBeenCalled()
	})

	test('reports a failed fetch and leaves the button alone', async () => {
		fetchUserData.mockImplementation(async () => {
			throw new Error('down')
		})

		await syncFavoriteButton(track('a'))

		expect(TrackPlayer.setNotificationButtonState).not.toHaveBeenCalled()
		expect(captureError.mock.calls[0]?.[2]).toBe(
			'Failed to sync media controls favorite button',
		)
	})
})

describe('onNotificationButtonPress', () => {
	test('favorites the track', async () => {
		await onNotificationButtonPress('favorite', track('a'), { isActive: true })

		expect(setFavorite).toHaveBeenCalledWith({ Id: 'a' }, true)
		expect(TrackPlayer.setNotificationButtonState).not.toHaveBeenCalled()
	})

	test('unfavorites the track', async () => {
		await onNotificationButtonPress('favorite', track('a'), { isActive: false })

		expect(setFavorite).toHaveBeenCalledWith({ Id: 'a' }, false)
	})

	test('reverts the button and reports when Jellyfin refuses', async () => {
		setFavorite.mockImplementation(async () => {
			throw new Error('down')
		})

		await onNotificationButtonPress('favorite', track('a'), { isActive: true })

		expect(TrackPlayer.setNotificationButtonState).toHaveBeenCalledWith({
			buttonId: 'favorite',
			trackIds: ['a'],
			isActive: false,
		})
		expect(captureError.mock.calls[0]?.[2]).toBe('Failed to favorite from media controls')
	})

	test('ignores other buttons', async () => {
		await onNotificationButtonPress('other', track('a'), { isActive: true })

		expect(setFavorite).not.toHaveBeenCalled()
	})

	test('ignores a press without a state', async () => {
		await onNotificationButtonPress('favorite', track('a'), {})

		expect(setFavorite).not.toHaveBeenCalled()
	})
})
