import React, { useState } from 'react'
import { ScrollView, ScrollViewContent, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import Icon from '../../Global/components/icon'
import JText from '../../Global/components/text'
import Button from '../../Global/utils/button'
import StatusBar from '../../Global/utils/status-bar'
import { RemoteImage } from '../../Global/utils/remote-image'
import type { SettingsStackParamList } from '../../../screens/Settings/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { useJellifyUser } from '../../../stores/auth'
import { usePublicServerInfo } from '../../../api/queries/public-server-info'
import getUserImageUrl from '../../../api/queries/image/utils/avatar'
import { useJellyfinServer } from '../../../hooks/auth/server'
import HTTPS from '../../../constants/protocols'
import { usePressable } from '../../../theme/pressable'
import { bodyLineHeights, sizableTextMetrics, sizeTokens, spaceTokens } from '../../../theme/tokens'
import SettingsNavRow from './settings-nav-row'

const AVATAR_SIZE = sizeTokens['6']

function UserAvatar({ url }: { url: string | undefined }): React.JSX.Element {
	const [failedUrl, setFailedUrl] = useState<string>()

	return (
		<View
			className='bg-background25'
			layout={{
				width: AVATAR_SIZE,
				height: AVATAR_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
				overflow: 'hidden',
			}}
			style={{ cornerRadius: AVATAR_SIZE / 2 }}>
			<Icon name='account-music' color='background' />
			{url && failedUrl !== url && (
				<RemoteImage
					url={url}
					resizeMode='cover'
					layout={{
						position: 'absolute',
						top: 0,
						left: 0,
						width: '100%',
						height: '100%',
					}}
					onFailure={() => setFailedUrl(url)}
				/>
			)}
		</View>
	)
}

export default function VerticalSettings(): React.JSX.Element {
	const { t } = useTranslation()

	const { top } = useSafeAreaInsets()
	const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	const [server] = useJellyfinServer()
	const { data: serverInfo } = usePublicServerInfo()
	const [user] = useJellifyUser()

	const isSecure = server?.url?.includes(HTTPS)

	const userAvatarUrl = getUserImageUrl()

	const profilePress = usePressable({
		onPress: () => navigation.navigate('Account'),
		opacity: 0.8,
	})

	return (
		<View className='bg-background' layout={{ flex: 1 }} testID='settings-screen-root'>
			<View className='bg-primary' layout={{ height: top }} />
			<StatusBar invertColors />

			<ScrollView
				layout={{ flex: 1 }}
				contentInsetAdjustmentBehavior='never'
				showsVerticalScrollIndicator={false}>
				<ScrollViewContent layout={{ paddingBottom: 160 }}>
					<View
						testID='settings-profile-card'
						className='bg-primary'
						layout={{
							paddingHorizontal: spaceTokens['4'],
							paddingVertical: spaceTokens['4'],
							marginBottom: spaceTokens['2'],
						}}
						gestureRecognizers={profilePress}>
						<View
							layout={{
								flexDirection: 'row',
								alignItems: 'center',
								gap: spaceTokens['3'],
							}}>
							<UserAvatar url={userAvatarUrl} />
							<View layout={{ flex: 1 }}>
								<JText
									fontSize='3'
									fontWeight='6'
									color='background'
									{...sizableTextMetrics('3')}>
									{user?.name ?? t('placeholders.unknownUser')}
								</JText>
								<View layout={{ flexDirection: 'row', alignItems: 'center' }}>
									<Icon
										name={isSecure ? 'lock' : 'lock-open'}
										color={isSecure ? 'success' : 'warning'}
										size='4'
									/>
									<JText
										fontSize='2'
										color='background'
										{...sizableTextMetrics(
											'2',
											undefined,
											bodyLineHeights['2'],
										)}>
										{serverInfo?.ServerName ?? t('placeholders.unknownServer')}
									</JText>
								</View>
							</View>
							<Icon name='chevron-right' color='background' />
						</View>
					</View>

					<SettingsNavRow
						testID='settings-nav-appearance'
						title={t('settings.sections.appearance')}
						icon='palette'
						route='Appearance'
						iconColor='primary'
					/>
					<SettingsNavRow
						testID='settings-nav-gestures'
						title={t('settings.sections.gestures')}
						icon='gesture-swipe'
						route='Gestures'
						iconColor='success'
					/>
					<SettingsNavRow
						testID='settings-nav-playback'
						title={t('settings.sections.playback')}
						icon='play-circle'
						route='Playback'
						iconColor='warning'
					/>
					<SettingsNavRow
						testID='settings-nav-storage'
						title={t('settings.sections.storage')}
						icon='harddisk'
						route='StorageManagement'
						iconColor='primary'
					/>
					<SettingsNavRow
						testID='settings-nav-privacy-developer'
						title={t('settings.sections.privacyDeveloper')}
						icon='shield-account'
						route='PrivacyDeveloper'
						iconColor='success'
					/>
					<SettingsNavRow
						testID='settings-nav-about'
						title={t('settings.sections.about')}
						icon='information'
						route='About'
						iconColor='primary'
					/>

					<View
						layout={{
							paddingHorizontal: spaceTokens['3'],
							paddingVertical: spaceTokens['4'],
						}}>
						<Button
							testID='settings-signout-button'
							size='md'
							backgroundColor='danger'
							borderColor='danger'
							onPress={() => navigation.navigate('SignOut')}
							icon={<Icon size='6' name='logout' color='background' />}>
							<JText
								fontSize='3'
								color='background'
								fontWeight='6'
								{...sizableTextMetrics('3', undefined, bodyLineHeights['3'])}>
								{t('settings.signOut')}
							</JText>
						</Button>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
