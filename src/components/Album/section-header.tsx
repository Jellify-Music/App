import { View } from 'nitro-ui-renderer'
import JText from '../Global/components/text'
import { sizableTextMetrics } from '../../theme/tokens'

interface AlbumSectionHeaderProps {
	discNumber: string
}

export default function AlbumSectionHeader({
	discNumber,
}: AlbumSectionHeaderProps): React.JSX.Element {
	const { lineHeight, layout } = sizableTextMetrics('3')

	return (
		<View
			className='bg-background'
			layout={{
				width: '100%',
				flexDirection: 'row',
				justifyContent: 'space-between',
				alignItems: 'center',
				paddingHorizontal: 7,
			}}>
			<JText
				fontWeight='6'
				lineHeight={lineHeight}
				layout={{
					padding: 7,
					paddingBottom: 7 + ('paddingBottom' in layout ? layout.paddingBottom : 0),
				}}>
				{`Disc ${discNumber}`}
			</JText>
		</View>
	)
}
