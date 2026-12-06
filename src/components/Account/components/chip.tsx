import React from 'react'
import { View } from 'nitro-ui-renderer'
import Icon, { type MaterialDesignIconsIconName } from '../../Global/components/icon'
import JText from '../../Global/components/text'
import type { ThemeKey } from '../../../theme/resolve'
import { sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

interface ServerInfoChipProps {
	label: string
	value: string
	icon?: MaterialDesignIconsIconName
	color?: ThemeKey
}

export default function ServerInfoChip({
	label,
	value,
	icon,
	color = 'borderColor',
}: ServerInfoChipProps): React.JSX.Element {
	return (
		<View
			layout={{
				flex: 1,
				minWidth: 140,
				flexDirection: 'row',
				alignItems: 'center',
				gap: spaceTokens['2'],
				padding: spaceTokens['2'],
			}}>
			{icon && <Icon name={icon} color={color} size='7' />}
			<View layout={{ flex: 1 }}>
				<JText fontSize='2' fontWeight='6' numberOfLines={1} {...sizableTextMetrics('2')}>
					{value}
				</JText>
				<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
					{label}
				</JText>
			</View>
		</View>
	)
}
