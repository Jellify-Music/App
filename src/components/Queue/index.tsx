import React from 'react'
import { View } from 'nitro-ui-renderer'
import { usePlayerContext } from '../../providers/Player'
import { useTheme } from '../../theme/ThemeProvider'

// TODO(#97): queue page.
export default function Queue(): React.JSX.Element {
	const theme = useTheme()
	const { pageHeight } = usePlayerContext()

	return <View layout={{ height: pageHeight }} style={{ background: theme.background }} />
}
