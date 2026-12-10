import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import Icon from '../components/icon'
import JText from '../components/text'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface CheckboxWithLabelProps {
	id?: string
	label: string
	checked: boolean
	onCheckedChange?: ((checked: boolean | 'indeterminate') => void) | undefined
	disabled?: boolean | undefined
}

const CHECKBOX_SIZE = 22

export function CheckboxWithLabel({
	id,
	label = 'Toggle',
	checked,
	onCheckedChange,
	disabled,
}: CheckboxWithLabelProps) {
	const toggle = () => onCheckedChange?.(!checked)
	const boxPress = usePressable({ onPress: toggle, disabled })
	const labelPress = usePressable({ onPress: () => !disabled && toggle(), disabled })

	return (
		<View layout={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
			<View
				layout={{
					width: CHECKBOX_SIZE,
					height: CHECKBOX_SIZE,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				style={[
					themed.background('background'),
					themed.outlined,
					disabled && { opacity: 0.45 },
					{ cornerRadius: 5 },
				]}
				testID={id}
				accessibilityLabel={label}
				gestureRecognizers={boxPress}>
				{checked ? <Icon name='check' color='primary' size='4' /> : null}
			</View>
			<View gestureRecognizers={labelPress}>
				<JText
					fontSize='4'
					{...sizableTextMetrics('4')}
					fontWeight='6'
					color={disabled ? 'borderColor' : 'primary'}>
					{label}
				</JText>
			</View>
		</View>
	)
}
