import { View } from 'nitro-ui-renderer'
import { sizableTextMetrics } from '../../../../theme/tokens'
import JText from '../text'

export default function ListStickyHeader({ text }: { text: string }) {
	return (
		<View className='bg-background'>
			<View className='flex-row items-center pl-2'>
				<JText
					className='m-2'
					fontSize='3'
					fontWeight='6'
					color='primary'
					{...sizableTextMetrics('3')}>
					{text}
				</JText>
			</View>
			<View className='h-1 bg-primary' />
		</View>
	)
}
