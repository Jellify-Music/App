import React from 'react'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import Button from '../Global/utils/button'
import SettingsSection from '../Settings/components/settings-section'
import AccountAvatar from './components/avatar'
import ServerInfoChip from './components/chip'
import type { SettingsStackParamList } from '../../screens/Settings/types'
import type { NativeStackNavigationProp } from '../../screens/types'
import { useJellyfinServer } from '../../hooks/auth/server'
import { usePublicServerInfo } from '../../api/queries/public-server-info'
import { useIsAudioMuseEnabled } from '../../api/queries/plugins'
import { useJellifyLibrary, useJellifyUser } from '../../stores/auth'
import HTTPS from '../../constants/protocols'
import getUserImageUrl from '../../api/queries/image/utils/avatar'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

export default function Account(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	const [server] = useJellyfinServer()
	const { data: serverInfo } = usePublicServerInfo()
	const isAudioMuseEnabled = useIsAudioMuseEnabled()
	const [user] = useJellifyUser()
	const [library] = useJellifyLibrary()

	const isSecure = server?.url?.includes(HTTPS)

	const userAvatarUrl = getUserImageUrl()

	return (
		<View className='bg-background' layout={{ flex: 1 }}>
			<ScrollView layout={{ flex: 1 }} showsVerticalScrollIndicator={false}>
				<ScrollViewContent>
					<View testID='settings-screen-account'>
						<View
							className='bg-primary'
							layout={{
								paddingHorizontal: spaceTokens['4'],
								paddingVertical: spaceTokens['5'],
								marginBottom: spaceTokens['2'],
								alignItems: 'center',
								gap: spaceTokens['3'],
							}}>
							<AccountAvatar url={userAvatarUrl} />
							<View layout={{ alignItems: 'center', gap: spaceTokens['1'] }}>
								<JText
									fontSize='3'
									fontWeight='6'
									color='background'
									{...sizableTextMetrics('3')}>
									{user?.name ?? t('placeholders.unknownUser')}
								</JText>
								<JText fontSize='2' color='background' {...sizableTextMetrics('2')}>
									{t('account.jellyfinUser')}
								</JText>
							</View>
						</View>

						<SettingsSection
							title={t('account.musicLibrary')}
							icon='book-music'
							iconColor='primary'
							defaultExpanded
							collapsible={false}>
							<View
								layout={{
									flexDirection: 'row',
									alignItems: 'center',
									justifyContent: 'space-between',
									padding: spaceTokens['2'],
								}}>
								<View
									layout={{
										flex: 1,
										flexDirection: 'row',
										alignItems: 'center',
										gap: spaceTokens['3'],
									}}>
									<View
										className='bg-primary'
										layout={{
											width: 40,
											height: 40,
											alignItems: 'center',
											justifyContent: 'center',
										}}
										style={{ cornerRadius: radiusTokens['2'] }}>
										<Icon
											name='music-box-multiple'
											color='background'
											size='7'
										/>
									</View>
									<View layout={{ flex: 1 }}>
										<JText
											fontSize='2'
											fontWeight='6'
											{...sizableTextMetrics('2')}>
											{library
												? (library.musicLibraryName ??
													t('placeholders.unknownLibrary'))
												: t('account.allLibraries')}
										</JText>
										<JText
											fontSize='2'
											color='borderColor'
											{...sizableTextMetrics('2')}>
											{t('account.currentLibrary')}
										</JText>
									</View>
								</View>
								<Button
									testID='account-change-library-button'
									backgroundColor='transparent'
									borderColor='borderColor'
									padding='2'
									onPress={() => navigation.navigate('LibrarySelection')}
									icon={<Icon name='swap-horizontal' color='color' size='7' />}>
									<JText fontSize='2' {...sizableTextMetrics('2')}>
										{t('common.change')}
									</JText>
								</Button>
							</View>
						</SettingsSection>

						<SettingsSection
							title={t('account.server')}
							icon={isSecure ? 'lock' : 'lock-open'}
							iconColor={isSecure ? 'success' : 'warning'}
							defaultExpanded
							collapsible={false}>
							<View layout={{ gap: spaceTokens['3'] }}>
								<View
									layout={{
										flexDirection: 'row',
										alignItems: 'center',
										gap: spaceTokens['3'],
									}}>
									<View
										className={isSecure ? 'bg-success' : 'bg-warning'}
										layout={{
											width: 40,
											height: 40,
											alignItems: 'center',
											justifyContent: 'center',
										}}
										style={{ cornerRadius: radiusTokens['2'] }}>
										<Icon name='server' color='background' size='7' />
									</View>
									<View layout={{ flex: 1 }}>
										<JText
											fontSize='3'
											fontWeight='6'
											{...sizableTextMetrics('3')}>
											{serverInfo?.ServerName ??
												t('placeholders.unknownServer')}
										</JText>
										<JText
											fontSize='2'
											color='borderColor'
											{...sizableTextMetrics('2')}>
											{server?.url ?? t('placeholders.unknownAddress')}
										</JText>
									</View>
								</View>

								<View
									layout={{
										flexDirection: 'row',
										flexWrap: 'wrap',
										gap: spaceTokens['2'],
									}}>
									<ServerInfoChip
										label={t('account.version')}
										value={serverInfo?.Version ?? t('common.unknown')}
										icon='information'
									/>
									<ServerInfoChip
										label={t('account.connection')}
										value={
											isSecure ? t('account.secure') : t('account.insecure')
										}
										icon={isSecure ? 'shield-check' : 'shield-alert'}
										color={isSecure ? 'success' : 'warning'}
									/>
									{isAudioMuseEnabled && (
										<ServerInfoChip
											label={t('account.detected')}
											value='AudioMuse AI'
											icon='creation'
											color='success'
										/>
									)}
								</View>
							</View>
						</SettingsSection>
					</View>
				</ScrollViewContent>
			</ScrollView>
		</View>
	)
}
