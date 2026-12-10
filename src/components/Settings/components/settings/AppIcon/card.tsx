import React from 'react'
import Icon from '../../../../Global/components/icon'
import JText from '../../../../Global/components/text'
import type { AppIconConfig } from '../../../../../types/Artwork/icon'
import AppIconPreview from './preview'
import { usePressable } from '../../../../../theme/pressable'
import { sizableTextMetrics } from '../../../../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../../../../theme/styles'

interface AppIconCardProps {
	appIcon: AppIconConfig
	isSelected: boolean
	onPress: () => void
}

const PRESSED_OPACITY = 0.6

export default function AppIconCard({ appIcon, isSelected, onPress }: AppIconCardProps) {
	const press = usePressable({ onPress, opacity: PRESSED_OPACITY })

	return (
		<View
			layout={{
				flex: 1,
				borderWidth: 1,
				padding: 10,
				alignItems: 'center',
				gap: 7,
			}}
			style={[themed.selectable(isSelected), { cornerRadius: 9 }]}
			gestureRecognizers={press}
			testID={`app-icon-${appIcon.value}`}>
			<AppIconPreview appIcon={appIcon} size={44} />
			<View layout={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
				<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
					{appIcon.label}
				</JText>
				{isSelected && <Icon size='5' name='check-circle-outline' color='primary' />}
			</View>
		</View>
	)
}
