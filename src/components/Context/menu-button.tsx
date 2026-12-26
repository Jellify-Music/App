import React from 'react'
import { ContextMenu, type ContextMenuProps } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { View } from 'unistyles'
import { usePressable } from '../../theme/pressable'
import Icon, { ICON_HIT_SLOP } from '../Global/components/icon'

const LAYOUT = { padding: ICON_HIT_SLOP, margin: -ICON_HIT_SLOP } as const

// Keeps the press from the row around the button
const claim = () => {}

/**
 * A button that opens a menu when tapped, for use inside pressable rows.
 *
 * On Android the renderer's ContextMenu cancels the presses around it before they have begun, so the
 * row would press too. A pressable around the button takes the press from the row instead.
 */
export default function MenuButton({
	menu,
	icon = 'dots-horizontal',
}: {
	menu: ContextMenuProps['menu']
	icon?: 'dots-horizontal' | 'dots-horizontal-circle-outline'
}): React.JSX.Element {
	const pressable = usePressable(
		Platform.OS === 'android' ? { onPress: claim, exclusive: true } : {},
	)

	return (
		<View layout={LAYOUT} gestureRecognizers={pressable}>
			<ContextMenu trigger='press' menu={menu} layout={LAYOUT}>
				<Icon name={icon} />
			</ContextMenu>
		</View>
	)
}
