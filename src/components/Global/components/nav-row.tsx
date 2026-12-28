import React from 'react'
import Icon, { type MaterialDesignIconsIconName } from './icon'
import JText from './text'
import type { ThemeKey } from '../../../theme/resolve'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import { View } from 'unistyles'
import { shared, themed } from '../../../theme/styles'

export interface NavRowProps {
	title: string
	icon: MaterialDesignIconsIconName
	onPress: () => void
	iconColor?: ThemeKey
	description?: string
	testID?: string
}

/**
 * A rounded row with an icon, a title and a chevron, that opens another screen.
 *
 * Used for the sections of the Settings and Library stacks.
 */
export default function NavRow({
	title,
	icon,
	onPress,
	iconColor = 'borderColor',
	description,
	testID,
}: NavRowProps): React.JSX.Element {
	const press = usePressable({ onPress, opacity: 0.7 })

	return (
		<View
			testID={testID}
			layout={{
				marginHorizontal: 13,
				marginVertical: 4,
				borderWidth: 2,
			}}
			style={[themed.background('background'), themed.border('borderColor'), shared.pill]}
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
