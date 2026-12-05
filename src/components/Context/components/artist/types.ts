import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { StackNavigation } from '../../../../screens/types'

export interface ArtistMenuRowsProps {
	artistIds: BaseItemDto['Id'][]
	stackNavigation?: StackNavigation | undefined
}

export interface ViewArtistMenuRowProps {
	artistId: BaseItemDto['Id']
	stackNavigation?: StackNavigation | undefined
}
