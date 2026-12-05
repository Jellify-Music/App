import { View } from 'nitro-ui-renderer'
import JText from '../text'

export default function ListStickyHeader({ text }: { text: string }) {
	return (
		<View className='flex-1 flex-row items-center pl-7 border-b border-primary bg-background'>
			<JText className='m-7' fontSize='3' fontWeight='6' color='primary'>
				{text}
			</JText>
		</View>
	)
}
