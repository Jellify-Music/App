import { sizableTextMetrics } from '../../../../theme/tokens'
import JText from '../text'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'

export default function ListStickyHeader({ text }: { text: string }) {
	return (
		<View style={themed.background('background')}>
			<View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 7 }}>
				<JText
					style={{ margin: 7 }}
					fontSize='3'
					fontWeight='6'
					color='primary'
					{...sizableTextMetrics('3')}>
					{text}
				</JText>
			</View>
			<View style={[{ height: 2 }, themed.background('primary')]} />
		</View>
	)
}
