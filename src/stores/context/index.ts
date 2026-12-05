import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { StackNavigation } from '../../screens/types'

export type ContextSheetParams = {
	item: BaseItemDto
	playlist?: BaseItemDto
	navigation?: StackNavigation | undefined
}

// TODO(#47): replace with the context sheet store
export const openContextSheet = (_params: ContextSheetParams): void => {}
