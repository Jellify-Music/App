import { TrackPlayer, type PlayerConfig } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { AndroidPermissions } from 'app-androidpermissions'
import { captureError, LoggingContext } from '../../utils/logging'
import { usePlayerSettingsStore } from '../../stores/settings/player'
import {
	syncDeviceProfiles,
	registerPlayerEventHandlers,
	restoreFromStorage,
} from './utils/initialization'
import { notificationButtons } from './utils/favorite-button'

export async function configureNitroPlayer(config: Partial<PlayerConfig>) {
	try {
		await TrackPlayer.configure(config)
	} catch (error) {
		captureError(error, LoggingContext.NitroPlayer, 'Failed to reconfigure TrackPlayer')
	}
}

export default function registerNitroPlayer() {
	const { lookahead: lookaheadCount } = usePlayerSettingsStore.getState()

	configureNitroPlayer({
		lookaheadCount,
		androidAutoEnabled: Platform.OS === 'android',
		carPlayEnabled: false,
		showInNotification: true,
		androidNotificationIcon: 'ic_notification',
		notificationButtons,
	})
		.then(() => {
			Initialize()

			if (Platform.OS === 'android') {
				const permissions = new AndroidPermissions()
				if (permissions.getApiLevel() >= 33) {
					permissions.request('android.permission.POST_NOTIFICATIONS')
				}
			}
		})
		.catch((error) => {
			captureError(error, LoggingContext.NitroPlayer, 'Failed to configure TrackPlayer')
		})
}

/**
 * Initializes the player by registering event handlers and restoring state from storage.
 * This function should be called once during app startup.
 */
function Initialize() {
	syncDeviceProfiles()

	registerPlayerEventHandlers()

	restoreFromStorage()
}
