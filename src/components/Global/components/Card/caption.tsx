import { View } from 'nitro-ui-renderer'
import JText from '../text'
import { sizableTextMetrics, sizeTokens } from '../../../../theme/tokens'
import { CAPTION_SPACER } from './height'
import type { CardCaptionAlign, CardSizeToken } from './types'

interface ItemCardCaptionProps {
	captionAlign: CardCaptionAlign
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	width: CardSizeToken
}

const textAlign = { center: 'center', left: 'start', right: 'end' } as const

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
					layout={{
						width: CAPTION_SPACER,
						height: CAPTION_SPACER,
						minWidth: CAPTION_SPACER,
						minHeight: CAPTION_SPACER,
					}}
				/>
			)}
		</View>
	)
}
