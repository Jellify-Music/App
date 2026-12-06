import type { ComponentProps } from 'react'
import { View } from 'nitro-ui-renderer'
import { usePressable } from '../../../theme/pressable'
import {
	bodyLineHeights,
	sizableTextMetrics,
	sizeTokens,
	spaceTokens,
	type SizeToken,
} from '../../../theme/tokens'
import { useRadioGroup } from '../components/radio-group'
import JText from '../components/text'

interface RadioGroupItemWithLabelProps {
	size: SizeToken
	value: string
	label: string
	circleRef?: ComponentProps<typeof View>['ref']
	labelRef?: ComponentProps<typeof JText>['ref']
}

export function RadioGroupItemWithLabel({
	size,
	value,
	label,
	circleRef,
	labelRef,
}: RadioGroupItemWithLabelProps) {
	const group = useRadioGroup()
	const checked = group.value === value
	const diameter = sizeTokens[size] / 2

	const select = () => group.onValueChange?.(value)
	const circlePress = usePressable({ onPress: select })
	const labelPress = usePressable({ onPress: select })

	return (
		<View
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: spaceTokens['2'],
				paddingVertical: spaceTokens['1-5'],
			}}>
			<View
				ref={circleRef}
				className='bg-background border border-borderColor'
				layout={{
					width: diameter,
					height: diameter,
					flexShrink: 0,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				style={{ cornerRadius: diameter / 2 }}
				accessibilityLabel={label}
				gestureRecognizers={circlePress}>
				{checked ? (
					<View
						className='bg-primary'
						layout={{ width: diameter / 2, height: diameter / 2 }}
						style={{ cornerRadius: diameter / 4 }}
					/>
				) : null}
			</View>
			<View layout={{ flexShrink: 1 }} gestureRecognizers={labelPress}>
				<JText
					ref={labelRef}
					fontSize='2'
					fontWeight='6'
					{...sizableTextMetrics('2', undefined, bodyLineHeights['3'])}>
					{label}
				</JText>
			</View>
		</View>
	)
}
