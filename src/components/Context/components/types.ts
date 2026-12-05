import type { BaseItemDto, ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import type { MaterialDesignIconsIconName } from '../../Global/components/icon'
import type { ThemeKey } from '../../../theme/resolve'

export type ContextMenuRowImageProp =
	| {
			iconName: MaterialDesignIconsIconName
			color?: ThemeKey
	  }
	| {
			imageType: ImageType
			item: BaseItemDto
			circular?: boolean
	  }
	| {
			progress: number
	  }

export interface ContextMenuRowProps {
	imageProp: ContextMenuRowImageProp
	label: string
	onPress?: () => void
	disabled?: boolean
}
