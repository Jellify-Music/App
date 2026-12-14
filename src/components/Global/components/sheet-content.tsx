import type { ReactNode } from 'react'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'

/** Keeps content clear of a native sheet's rounded edges. */
export const SHEET_CONTENT_INSET = 8

/** Clears the iOS grabber; Android's sheet already lays its drag handle out above the content. */
const SHEET_CONTENT_TOP = Platform.OS === 'ios' ? 16 : 0

/** Insets a native sheet's content from its edges and grabber. */
export default function SheetContent({
	fill,
	children,
}: {
	fill?: boolean
	children: ReactNode
}): React.JSX.Element {
	return (
		<View
			layout={{
				...(fill ? { flex: 1 } : {}),
				paddingTop: SHEET_CONTENT_TOP,
				paddingHorizontal: SHEET_CONTENT_INSET,
			}}>
			{children}
		</View>
	)
}
