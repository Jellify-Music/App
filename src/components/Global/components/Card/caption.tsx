import { View } from 'nitro-ui-renderer'
import JText from '../text'
import { sizableTextMetrics, sizeTokens, spaceTokens } from '../../../../theme/tokens'
import type { CardCaptionAlign, CardSizeToken } from './types'

interface ItemCardCaptionProps {
	captionAlign: CardCaptionAlign
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	width: CardSizeToken
}

const textAlign = { center: 'center', left: 'start', right: 'end' } as const

const SPACER = spaceTokens['4']

export default function ItemCardCaption({
	captionAlign = 'center',
	caption,
	subCaption,
	width,
}: ItemCardCaptionProps): React.JSX.Element | null {
	if (!caption) return null

	return (
		<View layout={{ width: sizeTokens[width] }}>
			<JText
				fontWeight='6'
				numberOfLines={1}
				fontSize='2'
				textAlign={textAlign[captionAlign]}
				{...sizableTextMetrics('2')}>
				{caption}
			</JText>

			{subCaption ? (
				<JText
					fontSize='2'
					numberOfLines={1}
					textAlign={textAlign[captionAlign]}
					{...sizableTextMetrics('2')}>
					{subCaption}
				</JText>
			) : (
				<View
					isUserInteractionEnabled={false}
					layout={{ width: SPACER, height: SPACER, minWidth: SPACER, minHeight: SPACER }}
				/>
			)}
		</View>
	)
}
