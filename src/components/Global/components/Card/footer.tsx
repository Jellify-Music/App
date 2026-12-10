import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import { useAppSettingsStore } from '../../../../stores/settings/app'
import { useTheme } from '../../../../theme/ThemeProvider'
import { glassTint } from '../../../../utils/glass'
import { supportedShadow } from '../../../../utils/shadows'
import Icon from '../icon'
import type { CardSize } from './types'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'

const footerTypesNeedingIndicating: BaseItemKind[] = [
	BaseItemKind.MusicAlbum,
	BaseItemKind.Playlist,
]

interface ItemCardComponentFooterProps {
	type: BaseItemKind
	size: CardSize
}

const shadow = [
	{
		offsetY: 3,
		offsetX: 0,
		blurRadius: 6,
		spreadDistance: 1,
		color: 'black',
	},
] as const

export default function ItemCardFooter({ size, type }: ItemCardComponentFooterProps) {
	const { hideItemIndicators } = useAppSettingsStore()
	const theme = useTheme()

	const displayFooter = footerTypesNeedingIndicating.includes(type) && !hideItemIndicators

	const iconName: 'cassette' | 'disc' = type === BaseItemKind.Playlist ? 'cassette' : 'disc'

	const cornerSize = size * 0.45
	const squareSize = cornerSize * Math.SQRT2
	const iconSize = cornerSize / 2.5
	const iconInset = cornerSize / 10

	if (!displayFooter) return null

	const backgroundLayout = {
		position: 'absolute',
		bottom: -squareSize / 2,
		right: -squareSize / 2,
		width: squareSize,
		height: squareSize,
	} as const

	return (
		<View
			testID='card-footer'
			isUserInteractionEnabled={false}
			layout={{
				position: 'absolute',
				bottom: 0,
				right: 0,
				width: cornerSize,
				height: cornerSize,
			}}>
			{isLiquidGlassSupported ? (
				<LiquidGlassView
					testID='card-footer-background'
					effect='regular'
					interactive={false}
					tintColor={glassTint(theme.primary)}
					layout={backgroundLayout}
					style={{ rotate: 45 }}
				/>
			) : (
				<View
					testID='card-footer-background'
					layout={backgroundLayout}
					style={[
						themed.background('primary'),
						{ rotate: 45, boxShadow: supportedShadow(shadow) },
					]}
				/>
			)}
			<Icon
				testID={`card-footer-${iconName}`}
				size={iconSize}
				color='background'
				name={iconName}
				layout={{
					position: 'absolute',
					bottom: iconInset,
					right: iconInset,
					width: iconSize,
					height: iconSize,
				}}
			/>
		</View>
	)
}
