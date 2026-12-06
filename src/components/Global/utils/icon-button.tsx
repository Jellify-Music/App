import { View } from 'nitro-ui-renderer'
import Icon, { type MaterialDesignIconsIconName } from '../components/icon'
import JText from '../components/text'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { usePressable } from '../../../theme/pressable'
import { getFontSize } from '../../../theme/helpers'
import { sizeTokens, spaceTokens, type FontSizeToken, type SizeToken } from '../../../theme/tokens'

interface IconButtonProps {
	onPress: () => void
	name: MaterialDesignIconsIconName
	title?: string | undefined
	circular?: boolean | undefined
	size?: FontSizeToken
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
	const dimension = size ? sizeTokens[size as SizeToken] : undefined

	return (
		<View
			testID={testID}
			className={circular ? 'border-primary rounded-full' : 'border-primary'}
			layout={{
				width: dimension,
				height: dimension,
				alignItems: 'center',
				justifyContent: 'center',
				padding: spaceTokens['1'],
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
