import { View } from 'nitro-ui-renderer'
import type { Patron } from '../../../types/patron'
import JText from '../../Global/components/text'
import { sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

export default function SupporterList({ patrons }: { patrons: Patron[] | undefined }) {
	if (!patrons?.length) return null
	return (
		<View
			layout={{
				flexDirection: 'row',
				flexWrap: 'wrap',
				gap: spaceTokens['2'],
				marginTop: spaceTokens['2'],
			}}>
			{patrons.map((patron, index) => (
				<JText
					key={index}
					fontSize='2'
					numberOfLines={1}
					{...sizableTextMetrics('2', { flexShrink: 1 })}>
					{patron.fullName}
				</JText>
			))}
		</View>
	)
}
