import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { StackNavigation } from '../../../../screens/types'

export interface ViewAlbumMenuRowProps {
	album: BaseItemDto
	stackNavigation?: StackNavigation | undefined
}
