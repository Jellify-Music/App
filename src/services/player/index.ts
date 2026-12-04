import { TrackPlayer, type PlayerConfig } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { AndroidPermissions } from 'app-androidpermissions'
import { DEFAULT_PLAYER_LOOKAHEAD } from '../../configs/player/index.config'
import { notificationButtons } from './utils/favorite-button'

export async function configureNitroPlayer(config: Partial<PlayerConfig>) {
	try {
		await TrackPlayer.configure(config)
	} catch (error) {
		console.error('Failed to reconfigure TrackPlayer', error)
	}
}

export default function registerNitroPlayer() {
	configureNitroPlayer({
		lookaheadCount: DEFAULT_PLAYER_LOOKAHEAD,
		androidAutoEnabled: Platform.OS === 'android',
		carPlayEnabled: false,
		showInNotification: true,
		androidNotificationIcon: 'ic_notification',
		notificationButtons,
	})
		.then(() => {
			if (Platform.OS === 'android') {
				const permissions = new AndroidPermissions()
				if (permissions.getApiLevel() >= 33) {
					permissions.request('android.permission.POST_NOTIFICATIONS')
				}
			}
		})
		.catch((error) => {
			console.error('Failed to configure TrackPlayer', error)
		})
}
