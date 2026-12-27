import type { ComponentProps } from 'react'
import { usePressable } from '../../../theme/pressable'
import { bodyLineHeights, sizableTextMetrics } from '../../../theme/tokens'
import { useRadioGroup } from '../components/radio-group'
import Icon, { type MaterialDesignIconsIconName } from '../components/icon'
import JText from '../components/text'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

const circleSizes = { '3': 36, '4': 44 } as const

interface RadioGroupItemWithLabelProps {
	size: keyof typeof circleSizes
	value: string
	label: string
	/** A second line under the label. */
	description?: string
	icon?: MaterialDesignIconsIconName
	circleRef?: ComponentProps<typeof View>['ref']
	labelRef?: ComponentProps<typeof JText>['ref']
}

export function RadioGroupItemWithLabel({
	size,
	value,
	label,
	description,
	icon,
	circleRef,
	labelRef,
}: RadioGroupItemWithLabelProps) {
	const group = useRadioGroup()
	const checked = group.value === value
	const diameter = circleSizes[size] / 2

	const select = () => group.onValueChange?.(value)
	const circlePress = usePressable({ onPress: select })
	const labelPress = usePressable({ onPress: select })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 7,
				paddingVertical: 4,
			}}>
			<View
				ref={circleRef}
				layout={{
					width: diameter,
					height: diameter,
					flexShrink: 0,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				style={[
					{ borderWidth: 1 },
					themed.background('background'),
					themed.border('borderColor'),
					{ cornerRadius: diameter / 2 },
				]}
				accessibilityLabel={label}
				gestureRecognizers={circlePress}>
				{checked ? (
					<View
						layout={{ width: diameter / 2, height: diameter / 2 }}
						style={[themed.background('primary'), { cornerRadius: diameter / 4 }]}
					/>
				) : null}
			</View>
			{icon ? <Icon name={icon} color={checked ? 'primary' : 'borderColor'} /> : null}
			<View layout={{ flexShrink: 1 }} gestureRecognizers={labelPress}>
				<JText
					ref={labelRef}
					fontSize='2'
					fontWeight='6'
					{...sizableTextMetrics('2', undefined, bodyLineHeights[size])}>
					{label}
				</JText>
				{description ? (
					<JText fontSize='2' color='borderColor' {...sizableTextMetrics('2')}>
						{description}
					</JText>
				) : null}
			</View>
		</View>
	)
}
