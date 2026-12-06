import type { TrackItem } from 'nitro-ui-player'
import type { QueuingType } from '../../enums/queuing-type'

export type Item = TrackItem

export type Section = {
	title: QueuingType
	data: Item[]
}
