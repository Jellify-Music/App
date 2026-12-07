import { Platform } from 'nitro-ui-core'
import {
	sizableTextLineBox,
	sizeTokens,
	spaceTokens,
	textMeasurementRounding,
} from '../../../../theme/tokens'
import type { CardSizeToken } from './types'

export const CAPTION_SPACER = spaceTokens['4']

const CAPTION_LINE =
	Platform.OS === 'ios' ? textMeasurementRounding(sizableTextLineBox) : sizableTextLineBox

export type ItemCardHeightProps = {
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	size?: CardSizeToken | undefined
}

export function itemCardHeight({ caption, subCaption, size = '10' }: ItemCardHeightProps): number {
	const artwork = spaceTokens['2'] + sizeTokens[size]
	if (!caption) return artwork
	const secondLine = subCaption ? CAPTION_LINE : CAPTION_SPACER
	return artwork + spaceTokens['1'] + CAPTION_LINE + secondLine
}
