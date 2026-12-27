import React from 'react'
import { Platform } from 'nitro-ui-core'
import { isRippleSupported, Ripple } from 'app-ripple'
import type { EventHandler } from '../../../../types/Events'
import Button from '../../../Global/utils/button'
import Icon, {
	iconGlyphSize,
	type MaterialDesignIconsIconName,
} from '../../../Global/components/icon'
import JText from '../../../Global/components/text'
import { bodyLineHeights, fontSizeTokens, sizableTextMetrics } from '../../../../theme/tokens'

const CHIP_PADDING = 7

const CHIP_BORDER_WIDTH = 1

/**
 * The chip's full height. The xs button size is only a minimum height, and glass clamps its corner radius to half
 * of the button's height: without the real height that clamp uses the minimum and squares off the corners
 */
const CHIP_LAYOUT = {
	height:
		Math.max(iconGlyphSize(fontSizeTokens['7']).height, bodyLineHeights['2']) +
		2 * (CHIP_PADDING + CHIP_BORDER_WIDTH),
} as const

/**
 * Material 3's chip corner radius. iOS chips are glass pills instead, whose radius {@link CHIP_LAYOUT}'s height sets
 */
const MATERIAL_CHIP_RADIUS = 8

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
	const content = (
		<JText
			fontWeight='6'
			color={active ? 'background' : 'color'}
			fontSize='2'
			{...sizableTextMetrics('2', undefined, bodyLineHeights['2'])}>
			{label}
		</JText>
	)

	const chipIcon = <Icon name={icon} color={active ? 'background' : 'color'} size='7' />

	if (Platform.OS === 'android') {
		// A Material 3 filter chip: outlined, filled when selected, and showing presses with a ripple rather than a
		// scale. Builds from before the ripple existed can get this over the air, so they keep the scale
		const chip = (
			<Button
				testID={testID}
				backgroundColor={active ? 'success' : 'transparent'}
				onPress={onPress}
				borderColor={active ? 'success' : 'borderColor'}
				borderRadius={MATERIAL_CHIP_RADIUS}
				padding={CHIP_PADDING}
				borderWidth={CHIP_BORDER_WIDTH}
				layout={CHIP_LAYOUT}
				scale={isRippleSupported ? 1 : undefined}
				size='xs'
				icon={chipIcon}>
				{content}
			</Button>
		)

		return isRippleSupported ? (
			<Ripple rippleCornerRadius={MATERIAL_CHIP_RADIUS}>{chip}</Ripple>
		) : (
			chip
		)
	}

	// Liquid Glass in both states, untinted until selected, so presses always respond the same way
	return (
		<Button
			testID={testID}
			backgroundColor={active ? 'success' : undefined}
			onPress={onPress}
			borderColor={active ? 'success' : 'borderColor'}
			padding={CHIP_PADDING}
			borderWidth={CHIP_BORDER_WIDTH}
			layout={CHIP_LAYOUT}
			size='xs'
			icon={chipIcon}>
			{content}
		</Button>
	)
}
