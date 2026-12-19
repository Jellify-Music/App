import { Platform } from 'nitro-ui-core'
import { sizableTextLineBox, textMeasurementRounding } from '../../../../theme/tokens'
import type { CardSize } from './types'

export const CAPTION_SPACER = 18

const CAPTION_LINE =
	Platform.OS === 'ios' ? textMeasurementRounding(sizableTextLineBox) : sizableTextLineBox

export type ItemCardHeightProps = {
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	size?: CardSize | undefined
}

export function itemCardHeight({ caption, subCaption, size = 104 }: ItemCardHeightProps): number {
	const artwork = 7 + size
	if (!caption) return artwork
	const secondLine = subCaption ? CAPTION_LINE : CAPTION_SPACER
	return artwork + 2 + CAPTION_LINE + secondLine
}
