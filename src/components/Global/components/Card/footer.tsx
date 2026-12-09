import { processColor, View } from 'nitro-ui-renderer'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import { useAppSettingsStore } from '../../../../stores/settings/app'
import { useTheme } from '../../../../theme/ThemeProvider'
import { sizeTokens } from '../../../../theme/tokens'
import { supportedShadow } from '../../../../utils/shadows'
import Icon from '../icon'
import type { CardSizeToken } from './types'

const footerTypesNeedingIndicating: BaseItemKind[] = [
	BaseItemKind.MusicAlbum,
	BaseItemKind.Playlist,
]

interface ItemCardComponentFooterProps {
	type: BaseItemKind
	size: CardSizeToken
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

const glassTintAlpha = 0x99

export default function ItemCardFooter({ size, type }: ItemCardComponentFooterProps) {
	const { hideItemIndicators } = useAppSettingsStore()
	const theme = useTheme()

	const displayFooter = footerTypesNeedingIndicating.includes(type) && !hideItemIndicators

	const iconName: 'cassette' | 'disc' = type === BaseItemKind.Playlist ? 'cassette' : 'disc'

	const cornerSize = sizeTokens[size] * 0.45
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
					tintColor={((processColor(theme.primary) & ~0xff) | glassTintAlpha) >>> 0}
					layout={backgroundLayout}
					style={{ rotate: 45 }}
				/>
			) : (
				<View
					testID='card-footer-background'
					className='bg-primary'
					layout={backgroundLayout}
					style={{ rotate: 45, boxShadow: supportedShadow(shadow) }}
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
