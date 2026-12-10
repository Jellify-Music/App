import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import Icon, { type MaterialDesignIconsIconName } from '../../Global/components/icon'
import JText from '../../Global/components/text'
import type { SettingsStackParamList } from '../../../screens/Settings/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import type { ThemeKey } from '../../../theme/resolve'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface SettingsNavRowProps {
	title: string
	icon: MaterialDesignIconsIconName
	route: keyof SettingsStackParamList
	iconColor?: ThemeKey
	description?: string
	testID?: string
}

export default function SettingsNavRow({
	title,
	icon,
	route,
	iconColor = 'borderColor',
	description,
	testID,
}: SettingsNavRowProps): React.JSX.Element {
	const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>()

	const press = usePressable({ onPress: () => navigation.navigate(route), opacity: 0.7 })

	return (
		<View
			testID={testID}
			layout={{
				marginHorizontal: 13,
				marginVertical: 4,
				borderWidth: 2,
			}}
			style={[
				themed.background('background'),
				themed.border('borderColor'),
				{ cornerRadius: 9 },
			]}
			gestureRecognizers={press}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
					paddingHorizontal: 13,
					paddingVertical: 13,
				}}>
				<View
					layout={{
						flex: 1,
						flexDirection: 'row',
						alignItems: 'center',
						gap: 13,
					}}>
					<Icon name={icon} color={iconColor} />
					<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
						{title}
					</JText>
					{description && (
						<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
							{description}
						</JText>
					)}
				</View>
				<Icon name='chevron-right' color='borderColor' size='7' />
			</View>
		</View>
	)
}
