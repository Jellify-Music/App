import { CommonActions } from '@react-navigation/core'
import { Alert } from 'app-alert'
import { DownloadManager, TrackPlayer } from 'nitro-ui-player'
import { useTranslation } from 'react-i18next'
import { usePublicServerInfo } from '../../api/queries/public-server-info'
import navigationRef from '../navigation'
import resetQueue from '../../player/queuing/reset'
import { useSignOut } from '../../stores/auth'
import { cancelAllQueuedDownloads } from '../../hooks/downloads/queue'

/**
 * Pauses playback, returns to the server address screen, and clears the
 * downloads, the queue and the session.
 */
export async function signOutAndReset(signOut: () => void): Promise<void> {
	await TrackPlayer.pause()

	navigationRef.dispatch(
		CommonActions.navigate('Login', {
			screen: 'ServerAddress',
		}),
	)

	navigationRef.dispatch(
		CommonActions.reset({
			index: 0,
			routes: [{ name: 'Login', params: { screen: 'ServerAddress' } }],
		}),
	)

	await cancelAllQueuedDownloads()
	await DownloadManager.deleteAllDownloads()
	resetQueue()
	signOut()
}

/**
 * @returns A function that asks to sign out in a system alert, and signs out
 * if the user confirms.
 */
export function useConfirmSignOut(): () => void {
	const { t } = useTranslation()

	const { data: server } = usePublicServerInfo()

	const signOut = useSignOut()

	return () =>
		Alert.alert(
			t('settings.signOutConfirm', { server: server?.ServerName ?? 'Jellyfin' }),
			undefined,
			[
				{ text: t('common.cancel'), style: 'cancel' },
				{
					text: t('settings.signOut'),
					style: 'destructive',
					onPress: () => void signOutAndReset(signOut),
				},
			],
			{ cancelable: true },
		)
}
