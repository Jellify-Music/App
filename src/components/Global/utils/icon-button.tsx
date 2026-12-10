import Icon, { type MaterialDesignIconsIconName } from '../components/icon'
import JText from '../components/text'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { usePressable } from '../../../theme/pressable'
import { getFontSize } from '../../../theme/helpers'
import { View } from 'unistyles'
import { themed, shared } from '../../../theme/styles'

/** Tamagui sizes the button with the size token of the same name as its font size token. */
const buttonSizes = { '4': 44, '7': 74 } as const

interface IconButtonProps {
	onPress: () => void
	name: MaterialDesignIconsIconName
	title?: string | undefined
	circular?: boolean | undefined
	size?: keyof typeof buttonSizes
	largeIcon?: boolean | undefined
	disabled?: boolean | undefined
	testID?: string | undefined
}

export default function IconButton({
	name,
	onPress,
	title,
	circular,
	size,
	disabled,
	testID,
}: IconButtonProps) {
	const pressable = usePressable({ onPress, scale: BUTTON_PRESS_STYLES.press })
	const dimension = size ? buttonSizes[size] : undefined

	return (
		<View
			testID={testID}
			style={[themed.border('primary'), circular && shared.pill]}
			layout={{
				width: dimension,
				height: dimension,
				alignItems: 'center',
				justifyContent: 'center',
				padding: 2,
				borderWidth: 4,
			}}

			gestureRecognizers={pressable}>
			<Icon
				size={getFontSize(size) + getFontSize('2')}
				name={name}
				disabled={disabled}
				color='primary'
			/>
			{title && (
				<JText textAlign='center' fontSize='3'>
					{title}
				</JText>
			)}
		</View>
	)
}
