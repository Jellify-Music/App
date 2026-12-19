import { type ViewProps } from 'nitro-ui-renderer'
import type { ThemeKey } from '../../../theme/resolve'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

type Layout = NonNullable<ViewProps['layout']>

export const SEPARATOR_HEIGHT = 1

/** A content-sized, stretched parent leaves its Separator out of its height: apply to its last child. */
export function separatorOverflow(layout: Layout & { marginBottom?: number } = {}): Layout {
	return { ...layout, marginBottom: (layout.marginBottom ?? 0) - SEPARATOR_HEIGHT }
}

interface SeparatorProps {
	borderColor: ThemeKey
	vertical?: boolean
	layout?: Layout
}

export default function Separator({
	borderColor,
	vertical,
	layout,
}: SeparatorProps): React.JSX.Element {
	return (
		<View
			layout={{
				...(vertical
					? { width: SEPARATOR_HEIGHT, alignSelf: 'stretch' }
					: { height: SEPARATOR_HEIGHT }),
				...layout,
			}}
			style={[
				themed.background(borderColor),
				vertical ? { translateX: -0.5 } : { translateY: -0.5 },
			]}
		/>
	)
}
