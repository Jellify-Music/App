import type { ComponentProps } from 'react'
import { View } from 'nitro-ui-renderer'
import { usePressable } from '../../../theme/pressable'
import { bodyLineHeights, sizableTextMetrics } from '../../../theme/tokens'
import { useRadioGroup } from '../components/radio-group'
import JText from '../components/text'

const circleSizes = { '3': 36, '4': 44 } as const

interface RadioGroupItemWithLabelProps {
	size: keyof typeof circleSizes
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
					{...sizableTextMetrics('2', undefined, bodyLineHeights[size])}>
					{label}
				</JText>
			</View>
		</View>
	)
}
