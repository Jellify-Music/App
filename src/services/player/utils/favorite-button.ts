import type { NotificationButtons } from 'nitro-ui-player'
import { FAVORITE_BUTTON_ID } from './favorite-button-state'

/**
 * A favorite toggle in the system media controls: Control Center and the
 * Lock Screen and CarPlay on iOS, the media notification and Android Auto on Android
 */
export const notificationButtons: NotificationButtons = {
	android: [
		{
			id: FAVORITE_BUTTON_ID,
			title: 'Favorite',
			icon: 'heart',
			activeIcon: 'heart_filled',
		},
	],
	ios: {
		lockScreen: [{ id: FAVORITE_BUTTON_ID, title: 'Favorite', command: 'like' }],
		carPlay: [{ id: FAVORITE_BUTTON_ID, icon: 'heart', activeIcon: 'heart.fill' }],
	},
}
