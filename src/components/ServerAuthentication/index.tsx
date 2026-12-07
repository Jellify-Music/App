import { useEffect, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { isEmpty, isUndefined } from 'lodash'
import { useTranslation } from 'react-i18next'
import { IS_MAESTRO_BUILD } from '../../configs/config'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import useAuthenticateUserByName from '../../api/mutations/authentication'
import { usePublicServerInfo } from '../../api/queries/public-server-info'
import type { NativeStackNavigationProp, RootStackParamList } from '../../screens/types'
import type LoginStackParamList from '../../screens/Login/types'
import { lineBoxMetrics, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import { useTheme } from '../../theme/ThemeProvider'
import Icon from '../Global/components/icon'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import { applyOpacity, Easing, useAnimatedValue, useBoundRef } from '../Global/utils/Animated'
import Button from '../Global/utils/button'
import Input from '../Global/utils/Input'

const FADE_MS = 300

const inputStyle = {
	backgroundColor: IS_MAESTRO_BUILD ? '#000' : undefined,
	color: IS_MAESTRO_BUILD ? '#000' : undefined,
}

export function useSignIn() {
	const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

	const [username, setUsername] = useState<string | undefined>(undefined)
	const [password, setPassword] = useState<string>('')

	const { mutate: authenticateUserByName, isPending } = useAuthenticateUserByName({
		onSuccess: () => rootNavigation.navigate('Tabs'),
	})

	const onSubmitEditing = () => {
		if (!isUndefined(username) && !isEmpty(username) && !isPending) {
			authenticateUserByName({ username, password })
		}
	}

	return { username, setUsername, password, setPassword, isPending, onSubmitEditing }
}

export default function ServerAuthentication(): React.JSX.Element {
	const { t } = useTranslation()
	const theme = useTheme()

	const navigation = useNavigation<NativeStackNavigationProp<LoginStackParamList>>()

	const { data: serverInfo } = usePublicServerInfo()

	const { username, setUsername, password, setPassword, isPending, onSubmitEditing } = useSignIn()

	// Upstream's exiting FadeOut is not ported: NitroUI has no exit transitions (margelo/nitro-ui#1047)
	const reducedMotion = useReducedMotion()
	const opacity = useAnimatedValue(reducedMotion ? 1 : 0)
	const fade = useBoundRef(opacity, applyOpacity)

	useEffect(() => {
		if (reducedMotion) return
		opacity.timing(1, { duration: FADE_MS, easing: Easing.in(Easing.ease) })
		return () => opacity.cancel()
	}, [opacity, reducedMotion])

	return (
		<View
			layout={{
				flex: 1,
				justifyContent: 'space-between',
				marginHorizontal: spaceTokens['4'],
			}}
			testID='server_authentication_screen'>
			<View layout={{ gap: spaceTokens['2'], flex: 1, justifyContent: 'flex-start' }}>
				<View ref={fade}>
					<JText
						fontSize={28}
						{...lineBoxMetrics(28, 34)}
						fontWeight={800}
						textAlign='center'
						testID='server_authentication_title'>
						{t('login.signInTo', { server: serverInfo?.ServerName ?? 'Jellyfin' })}
					</JText>
					<JText
						fontSize={22}
						{...lineBoxMetrics(22, 26)}
						fontWeight={600}
						textAlign='center'>
						{serverInfo?.Version ?? t('login.unknownVersion')}
					</JText>
				</View>
			</View>

			<View layout={{ gap: spaceTokens['4'], flex: 1, justifyContent: 'flex-end' }}>
				<Input
					prependElement={<Icon name='human-greeting-variant' color='primary' />}
					placeholder={t('login.username')}
					value={username}
					style={inputStyle}
					testID='username_input'
					secureTextEntry={IS_MAESTRO_BUILD} // If Maestro build, don't show the username as screen Records
					onChangeText={setUsername}
					autoCapitalize='none'
					autoCorrect={false}
					autoComplete='username'
					textContentType='username'
					importantForAutofill='yes'
					returnKeyType='next'
					autoFocus
					clearButtonMode='while-editing'
					onSubmitEditing={onSubmitEditing}
				/>

				<Input
					prependElement={<Icon name='lock-outline' color='primary' />}
					placeholder={t('login.password')}
					value={password}
					onChangeText={setPassword}
					autoCapitalize='none'
					autoCorrect={false}
					autoComplete='password'
					textContentType='password'
					importantForAutofill='yes'
					returnKeyType='done'
					testID='password_input'
					style={inputStyle}
					secureTextEntry
					clearButtonMode='while-editing'
					onSubmitEditing={onSubmitEditing}
				/>

				<Button
					backgroundColor={isEmpty(username) || isPending ? 'neutral' : 'primary'}
					borderColor='transparent'
					testID='sign_in_button'
					onPress={onSubmitEditing}
					color='background'>
					{isPending ? (
						<Spinner color='background' />
					) : (
						<JText
							color='background'
							fontSize='3'
							{...sizableTextMetrics('3')}
							fontWeight='6'>
							{t('login.signIn')}
						</JText>
					)}
				</Button>

				<View layout={{ height: 0, flexShrink: 1, alignSelf: 'stretch' }}>
					<View
						style={{ background: theme.borderColor }}
						layout={{ position: 'absolute', top: -0.5, left: 0, right: 0, height: 1 }}
					/>
				</View>

				<Button
					color='primary'
					borderColor='transparent'
					onPress={() => navigation.navigate('QuickConnect')}
					icon={<Icon size='6' name='chevron-right' color='primary' />}
					opacity={ICON_PRESS_STYLES.press}>
					<JText color='primary' fontSize='3' {...sizableTextMetrics('3')} fontWeight='6'>
						{t('login.useQuickConnect')}
					</JText>
				</Button>
			</View>
		</View>
	)
}
