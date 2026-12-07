import { View } from 'nitro-ui-renderer'
import { usePressable } from '../../../theme/pressable'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../../theme/tokens'
import Icon from '../components/icon'
import JText from '../components/text'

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
		<View layout={{ flexDirection: 'row', alignItems: 'center', gap: spaceTokens['3'] }}>
			<View
				className={`bg-background border border-borderColor${disabled ? ' opacity-[0.45]' : ''}`}
				layout={{
					width: CHECKBOX_SIZE,
					height: CHECKBOX_SIZE,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				style={{ cornerRadius: radiusTokens['2'] }}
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
