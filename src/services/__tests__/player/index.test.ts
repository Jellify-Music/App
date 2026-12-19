import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { Platform } from 'nitro-ui-core'
import {
	PlayerQueue,
	TrackPlayer,
	resetNitroPlayerMock,
} from '../../../../tests/mocks/nitro-ui-player'

const apiLevel = { value: 33 }
const request = mock((..._args: unknown[]) => {})

mock.module('app-androidpermissions', () => ({
	AndroidPermissions: class {
		getApiLevel = () => apiLevel.value
		request = request
	},
}))

const { usePlayerSettingsStore } = await import('../../../stores/settings/player')
const { usePlayerQueueStore } = await import('../../../stores/player/queue')
const { default: registerNitroPlayer } = await import('../../player')

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
	resetNitroPlayerMock()
	request.mockClear()
	apiLevel.value = 33
	Platform.OS = 'ios'
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
})

describe('registerNitroPlayer', () => {
	test('configures the player with the stored lookahead', async () => {
		usePlayerSettingsStore.setState({ lookahead: 5 })

		registerNitroPlayer()
		await settle()

		expect(TrackPlayer.configure).toHaveBeenCalledWith(
			expect.objectContaining({
				lookaheadCount: 5,
				androidAutoEnabled: false,
				carPlayEnabled: false,
				showInNotification: true,
				androidNotificationIcon: 'ic_notification',
			}),
		)
	})

	test('registers the handlers and restores the queue once configured', async () => {
		registerNitroPlayer()
		await settle()

		expect(TrackPlayer.onChangeTrack).toHaveBeenCalledTimes(1)
		expect(TrackPlayer.onTracksNeedUpdate).toHaveBeenCalledTimes(1)
		expect(TrackPlayer.getState).toHaveBeenCalled()
		expect(TrackPlayer.setRepeatMode).toHaveBeenCalledWith('off')
		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
		expect(request).not.toHaveBeenCalled()
	})

	test('asks for the notification permission on Android 13 and later', async () => {
		Platform.OS = 'android'

		registerNitroPlayer()
		await settle()

		expect(TrackPlayer.configure).toHaveBeenCalledWith(
			expect.objectContaining({ androidAutoEnabled: true }),
		)
		expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS')
	})

	test('does not ask for the notification permission before Android 13', async () => {
		Platform.OS = 'android'
		apiLevel.value = 32

		registerNitroPlayer()
		await settle()

		expect(request).not.toHaveBeenCalled()
	})

	test('still initializes when configuring fails', async () => {
		TrackPlayer.configure.mockImplementation(async () => {
			throw new Error('no engine')
		})

		registerNitroPlayer()
		await settle()

		expect(TrackPlayer.onChangeTrack).toHaveBeenCalledTimes(1)
	})
})
