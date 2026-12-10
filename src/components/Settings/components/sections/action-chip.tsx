import React from 'react'
import type { EventHandler } from '../../../../types/Events'
import Button from '../../../Global/utils/button'
import Icon, { type MaterialDesignIconsIconName } from '../../../Global/components/icon'
import JText from '../../../Global/components/text'
import { bodyLineHeights, sizableTextMetrics } from '../../../../theme/tokens'

interface ActionChipProps {
	active: boolean
	label: string
	icon: MaterialDesignIconsIconName
	onPress: EventHandler
	testID?: string
}

export default function ActionChip({
	active,
	label,
	icon,
	onPress,
	testID,
}: ActionChipProps): React.JSX.Element {
	return (
		<Button
			testID={testID}
			backgroundColor={active ? 'success' : 'transparent'}
			onPress={onPress}
			borderColor={active ? 'success' : 'borderColor'}
			padding={7}
			size='xs'
			borderRadius={0}
			icon={<Icon name={icon} color={active ? 'background' : 'color'} size='7' />}>
			<JText
				fontWeight='6'
				color={active ? 'background' : 'color'}
				fontSize='2'
				{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
				{label}
			</JText>
		</Button>
	)
}
