import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { CommonActions } from '@react-navigation/core'
import { DownloadManager, TrackPlayer } from 'nitro-ui-player'
import { useTranslation } from 'react-i18next'
import type { SettingsStackParamList } from './types'
import type { NativeStackNavigationProp } from '../types'
import Button from '../../components/Global/utils/button'
import Icon from '../../components/Global/components/icon'
import JText from '../../components/Global/components/text'
import { usePublicServerInfo } from '../../api/queries/public-server-info'
import navigationRef from '../navigation'
import resetQueue from '../../player/queuing/reset'
import { useSignOut } from '../../stores/auth'
import { useSheetSafeAreaViewInsets } from '../../providers/WindowSafeArea'
import { lineBoxMetrics, spaceTokens } from '../../theme/tokens'

export default function SignOutModal(): React.JSX.Element {
	const { t } = useTranslation()

	const { data: server } = usePublicServerInfo()

	const settingsStackNavigation =
		useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	const signOut = useSignOut()

	const { top, right, bottom, left } = useSheetSafeAreaViewInsets()

	const clearDownloads = async () => {
		await DownloadManager.deleteAllDownloads()
	}

	const onSignOut = async () => {
		await TrackPlayer.pause()

		settingsStackNavigation.goBack()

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

		await clearDownloads()
		resetQueue()
		signOut()
	}

	return (
		<View
			layout={{
				paddingTop: top,
				paddingRight: right,
				paddingBottom: bottom,
				paddingLeft: left,
			}}>
			<View layout={{ margin: spaceTokens['4'], gap: spaceTokens['4'] }}>
				<JText fontSize={22} {...lineBoxMetrics(22, 26)} fontWeight={600}>
					{`Sign out of ${server?.ServerName ?? 'Jellyfin'}?`}
				</JText>
				<View layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
					<Button
						testID='sign-out-cancel-button'
						icon={<Icon name='chevron-left' size='7' color='borderColor' />}
						borderWidth='1'
						borderColor='borderColor'
						color='borderColor'
						layout={{ flex: 1 }}
						onPress={settingsStackNavigation.goBack}>
						{t('common.cancel')}
					</Button>
					<Button
						testID='sign-out-button'
						layout={{ flex: 1 }}
						icon={<Icon name='logout' size='7' color='danger' />}
						borderColor='danger'
						color='danger'
						onPress={onSignOut}>
						{t('settings.signOut')}
					</Button>
				</View>
			</View>
		</View>
	)
}
